import { randomBytes } from "node:crypto";
import {
  del,
  issueSignedToken,
  list,
  presignUrl,
  type ListBlobResultBlob,
} from "@vercel/blob";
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

// The store is public: a photo's URL is permanent and only as secret as its code.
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
          pathname: `sessions/${code}/${index + 1}.${PHOTO_EXTENSIONS[contentType]}`,
          allowedContentTypes: [contentType],
          maximumSizeInBytes: MAX_PHOTO_BYTES,
          addRandomSuffix: false,
          allowOverwrite: false,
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

/**
 * Photo URLs for a normalized code, in shot order. Empty when the code has no
 * photos, null when storage is unavailable.
 */
export async function getPhotos(code: string): Promise<string[] | null> {
  return pictureManifest[code] ?? getSessionPhotos(code);
}

/** Like getPhotos, but only booth sessions stored in Blob (no demo galleries). */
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

/** Deletes every photo of a session. Returns false when nothing could be deleted. */
export async function deleteGallery(code: string) {
  if (!CODE_PATTERN.test(code)) return false;

  try {
    const blobs = await listAllBlobs(`sessions/${code}/`);
    if (blobs.length === 0) return false;
    await del(blobs.map((blob) => blob.url));
    return true;
  } catch (error) {
    console.error("Gallery deletion failed:", error);
    return false;
  }
}
