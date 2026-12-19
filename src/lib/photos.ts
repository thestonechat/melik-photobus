import { randomBytes } from "node:crypto";
import {
  del,
  issueSignedToken,
  list,
  presignUrl,
  type ListBlobResultBlob,
} from "@vercel/blob";
import { after } from "next/server";
import { pictureManifest } from "@/data/pictures";

const PHOTO_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type PhotoContentType = keyof typeof PHOTO_EXTENSIONS;

// Crockford base32: 8 symbols of 5 bits each make a 40-bit code.
const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 8;
const CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{8}$/;

const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const UPLOAD_TTL_MS = 15 * 60 * 1000;

/** How long a session's guest page and stored photos live, counted from its first upload. */
export const PHOTO_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// How long the Blob CDN and browsers may keep a raw blob URL's response.
const PHOTO_CACHE_MAX_AGE_SECONDS = 60 * 60;

// The store is public, so a raw blob URL works until the blob is deleted.
// Guests therefore never see one: pages and the API hand out
// /api/photos/<CODE>/<n>, which checks expiry and revocation on every request
// and streams the photo. New uploads also get a random 128-bit path segment
// (sessions/<CODE>/<secret>/<n>.<ext>), so a raw URL cannot be derived from
// the code. Expired sessions are deleted by the daily /api/cron/expire-photos
// job, or sooner when someone asks for them; revoked ones at once.
const BLOB_ACCESS = "public";

export function isPhotoContentType(value: unknown): value is PhotoContentType {
  return typeof value === "string" && Object.hasOwn(PHOTO_EXTENSIONS, value);
}

export function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

function generateCode() {
  return Array.from(
    randomBytes(CODE_LENGTH),
    (byte) => CODE_ALPHABET[byte & 31],
  ).join("");
}

/**
 * Presigns one direct-to-Blob upload per file. Tokens scope to one exact
 * pathname or the whole store, so a single store-wide token (one network call)
 * signs them all. Each URL's signature pins its own pathname and limits, and
 * `clientSigningToken` never leaves this function.
 *
 * Returns null when storage is unavailable.
 */
export async function createPhotoSession(contentTypes: PhotoContentType[]) {
  try {
    const code = generateCode();
    const secret = randomBytes(16).toString("hex");
    const token = await issueSignedToken({
      pathname: "*",
      operations: ["put"],
      allowedContentTypes: Object.keys(PHOTO_EXTENSIONS),
      maximumSizeInBytes: MAX_PHOTO_BYTES,
      validUntil: Date.now() + UPLOAD_TTL_MS,
    });

    const uploads = await Promise.all(
      contentTypes.map(async (contentType, index) => {
        const { presignedUrl } = await presignUrl(token, {
          operation: "put",
          access: BLOB_ACCESS,
          pathname: `sessions/${code}/${secret}/${index + 1}.${PHOTO_EXTENSIONS[contentType]}`,
          allowedContentTypes: [contentType],
          maximumSizeInBytes: MAX_PHOTO_BYTES,
          addRandomSuffix: false,
          allowOverwrite: false,
          cacheControlMaxAge: PHOTO_CACHE_MAX_AGE_SECONDS,
        });
        return {
          method: "PUT",
          url: presignedUrl,
          // Access is not part of the URL: the SDK's own put() sends it as a header.
          headers: {
            "content-type": contentType,
            "x-vercel-blob-access": BLOB_ACCESS,
          },
        };
      }),
    );

    return {
      code,
      expiresAt: new Date(token.validUntil).toISOString(),
      // Expiry really counts from the first upload, which lands within the
      // 15-minute upload window, so this is at most that much early.
      photosExpireAt: new Date(Date.now() + PHOTO_TTL_MS).toISOString(),
      uploads,
    };
  } catch (error) {
    console.error("Photo session creation failed:", error);
    return null;
  }
}

/** Every blob under a prefix, following list() pagination. */
export async function listAllBlobs(prefix: string) {
  const blobs: ListBlobResultBlob[] = [];
  let cursor: string | undefined;
  let hasMore = true;

  while (hasMore) {
    const page = await list({ prefix, cursor });
    blobs.push(...page.blobs);
    ({ cursor, hasMore } = page);
  }
  return blobs;
}

// Pathnames number from 1, so a numeric compare keeps 10 after 9.
function byShotOrder(a: ListBlobResultBlob, b: ListBlobResultBlob) {
  return a.pathname.localeCompare(b.pathname, "en", { numeric: true });
}

async function listSessionPhotos(code: string) {
  const blobs = await listAllBlobs(`sessions/${code}/`);
  return blobs.sort(byShotOrder).map((blob) => blob.url);
}

/** When a session expires: PHOTO_TTL_MS after its earliest upload. */
function sessionExpiry(blobs: ListBlobResultBlob[]) {
  const firstUpload = Math.min(...blobs.map((blob) => blob.uploadedAt.getTime()));
  return new Date(firstUpload + PHOTO_TTL_MS);
}

type SessionState =
  | { status: "live"; blobs: ListBlobResultBlob[]; expiresAt: Date }
  | { status: "expired"; expiresAt: Date }
  | { status: "missing" };

/**
 * A booth session as guests may see it, read through list(), which is
 * consistent right after a delete. It counts as expired from PHOTO_TTL_MS
 * after its first upload, even before the daily cleanup has run; asking for
 * an expired session deletes its photos once the response is sent.
 * Throws when storage is unavailable.
 */
async function loadSession(code: string): Promise<SessionState> {
  if (!CODE_PATTERN.test(code)) return { status: "missing" };

  const blobs = await listAllBlobs(`sessions/${code}/`);
  if (blobs.length === 0) return { status: "missing" };

  const expiresAt = sessionExpiry(blobs);
  if (expiresAt.getTime() <= Date.now()) {
    after(() =>
      deleteBlobs(blobs.map((blob) => blob.url)).catch((error) =>
        console.error("Expired session deletion failed:", error),
      ),
    );
    return { status: "expired", expiresAt };
  }
  return { status: "live", blobs: blobs.sort(byShotOrder), expiresAt };
}

/** The guest-facing URL of a session's nth photo (from 1). */
function guestPhotoUrl(code: string, n: number) {
  return `/api/photos/${code}/${n}`;
}

export type PhotoLookup =
  | { status: "found"; photos: string[]; expiresAt: string | null }
  | { status: "expired"; expiresAt: string }
  | { status: "missing" };

/**
 * What a guest may see for a normalized code. Booth photos come back as
 * /api/photos/<CODE>/<n> URLs, never raw blob URLs. Demo galleries never
 * expire. Null when storage is unavailable.
 */
export async function lookupPhotos(code: string): Promise<PhotoLookup | null> {
  const demo = pictureManifest[code];
  if (demo) return { status: "found", photos: demo, expiresAt: null };

  try {
    const session = await loadSession(code);
    if (session.status === "missing") return session;
    if (session.status === "expired") {
      return { status: "expired", expiresAt: session.expiresAt.toISOString() };
    }
    return {
      status: "found",
      photos: session.blobs.map((_, i) => guestPhotoUrl(code, i + 1)),
      expiresAt: session.expiresAt.toISOString(),
    };
  } catch (error) {
    console.error("Photo lookup failed:", error);
    return null;
  }
}

export type PhotoFile =
  | { status: "found"; url: string; extension: string }
  | { status: "expired" }
  | { status: "missing" };

/**
 * The stored blob behind a guest photo URL, only while its session is live.
 * Null when storage is unavailable.
 */
export async function getPhotoFile(code: string, n: number): Promise<PhotoFile | null> {
  try {
    const session = await loadSession(code);
    if (session.status !== "live") return { status: session.status };

    const blob = session.blobs[n - 1];
    if (!blob) return { status: "missing" };
    return {
      status: "found",
      url: blob.url,
      extension: blob.pathname.split(".").pop() ?? "jpg",
    };
  } catch (error) {
    console.error("Photo file lookup failed:", error);
    return null;
  }
}

/** Every photo of a booth session, expired or not, for the admin panel. */
export async function getSessionPhotos(code: string): Promise<string[] | null> {
  if (!CODE_PATTERN.test(code)) return [];

  try {
    return await listSessionPhotos(code);
  } catch (error) {
    console.error("Photo lookup failed:", error);
    return null;
  }
}

export interface Gallery {
  code: string;
  photoCount: number;
  firstUploadAt: string;
  thumbnailUrl: string;
}

/** Every booth session in the store, newest first. Null when storage is unavailable. */
export async function listGalleries(): Promise<Gallery[] | null> {
  try {
    const sessions = new Map<string, ListBlobResultBlob[]>();
    for (const blob of await listAllBlobs("sessions/")) {
      const code = blob.pathname.split("/")[1];
      sessions.set(code, [...(sessions.get(code) ?? []), blob]);
    }

    return [...sessions]
      .map(([code, blobs]) => ({
        code,
        photoCount: blobs.length,
        firstUploadAt: new Date(
          Math.min(...blobs.map((blob) => blob.uploadedAt.getTime())),
        ).toISOString(),
        thumbnailUrl: blobs.sort(byShotOrder)[0].url,
      }))
      .sort((a, b) => b.firstUploadAt.localeCompare(a.firstUploadAt));
  } catch (error) {
    console.error("Gallery listing failed:", error);
    return null;
  }
}

// Keeps each del() request a modest size.
const DELETE_BATCH_SIZE = 500;

async function deleteBlobs(urls: string[]) {
  for (let i = 0; i < urls.length; i += DELETE_BATCH_SIZE) {
    await del(urls.slice(i, i + DELETE_BATCH_SIZE));
  }
}

/**
 * Deletes every photo of a session, which also takes its guest page down.
 * Returns how many photos were deleted (0 when there were none), or null when
 * storage is unavailable.
 */
export async function deleteGallery(code: string): Promise<number | null> {
  if (!CODE_PATTERN.test(code)) return 0;

  try {
    const blobs = await listAllBlobs(`sessions/${code}/`);
    await deleteBlobs(blobs.map((blob) => blob.url));
    return blobs.length;
  } catch (error) {
    console.error("Gallery deletion failed:", error);
    return null;
  }
}

/**
 * Deletes every session whose PHOTO_TTL_MS has run out. Returns how many
 * sessions and photos were deleted, or null when storage is unavailable.
 */
export async function deleteExpiredSessions(now = Date.now()) {
  try {
    const sessions = new Map<string, ListBlobResultBlob[]>();
    for (const blob of await listAllBlobs("sessions/")) {
      const code = blob.pathname.split("/")[1];
      sessions.set(code, [...(sessions.get(code) ?? []), blob]);
    }

    const expired = [...sessions.values()].filter(
      (blobs) => sessionExpiry(blobs).getTime() <= now,
    );
    await deleteBlobs(expired.flatMap((blobs) => blobs.map((blob) => blob.url)));

    return {
      sessions: expired.length,
      photos: expired.reduce((total, blobs) => total + blobs.length, 0),
    };
  } catch (error) {
    console.error("Expired session cleanup failed:", error);
    return null;
  }
}
