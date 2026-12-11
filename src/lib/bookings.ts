import { randomBytes } from "node:crypto";
import { del, put, type ListBlobResultBlob } from "@vercel/blob";
import { listAllBlobs } from "@/lib/photos";
import {
  isBookingStatus,
  type Booking,
  type BookingRequest,
  type BookingStatus,
} from "@/lib/bookingModel";

// The Blob store is public: anyone who knows a booking's URL can read it, so
// the unguessable 96-bit random part of the id is the only thing keeping
// customer details private. Never expose ids or blob URLs outside the admin.
//
// Layout, per booking:
//   bookings/<id>.json       the request, written once and never overwritten
//   bookings/<id>.<status>   tiny marker for "contacted" or "done"; none = "new"
//
// Public blob URLs are CDN-cached for a month, query strings don't bust that,
// and an overwritten or deleted blob can be served stale for a while. So
// nothing that changes is ever read through a URL: status lives in pathnames,
// which list() (an API call, consistent right after a write) reports.
const PREFIX = "bookings/";
const PATHNAME_PATTERN = /^bookings\/([0-9a-z]+-[0-9a-f]{24})\.([a-z]+)$/;
const ID_PATTERN = /^[0-9a-z]+-[0-9a-f]{24}$/;

type StoredBooking = Omit<Booking, "status">;

// Base36 time first so ids, and therefore pathnames, sort by creation time.
function generateId() {
  return `${Date.now().toString(36)}-${randomBytes(12).toString("hex")}`;
}

function parsePathname(pathname: string) {
  const match = PATHNAME_PATTERN.exec(pathname);
  return match ? { id: match[1], kind: match[2] } : null;
}

/** One booking's blobs, keyed by kind: "json" or a status. */
async function listBookingBlobs(id: string) {
  const blobs = await listAllBlobs(`${PREFIX}${id}.`);
  return new Map(
    blobs.flatMap((blob) => {
      const parsed = parsePathname(blob.pathname);
      return parsed?.id === id ? [[parsed.kind, blob] as const] : [];
    }),
  );
}

async function readBooking(json: ListBlobResultBlob): Promise<StoredBooking> {
  const response = await fetch(json.url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Booking read failed: ${response.status}`);
  return (await response.json()) as StoredBooking;
}

/** Stores a validated request. Returns false when storage is unavailable. */
export async function saveBooking(request: BookingRequest) {
  try {
    const booking: StoredBooking = {
      ...request,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    await put(`${PREFIX}${booking.id}.json`, JSON.stringify(booking), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: "application/json",
    });
    return true;
  } catch (error) {
    console.error("Booking storage failed:", error);
    return false;
  }
}

/** Every booking, newest first. Null when storage is unavailable. */
export async function listBookings(): Promise<Booking[] | null> {
  try {
    const jsons: ListBlobResultBlob[] = [];
    // A failed cleanup can leave two markers: the latest one wins.
    const markers = new Map<string, { status: BookingStatus; uploadedAt: Date }>();

    for (const blob of await listAllBlobs(PREFIX)) {
      const parsed = parsePathname(blob.pathname);
      if (parsed?.kind === "json") {
        jsons.push(blob);
      } else if (parsed && isBookingStatus(parsed.kind)) {
        const current = markers.get(parsed.id);
        if (!current || blob.uploadedAt >= current.uploadedAt) {
          markers.set(parsed.id, { status: parsed.kind, uploadedAt: blob.uploadedAt });
        }
      }
    }

    jsons.sort((a, b) => b.pathname.localeCompare(a.pathname));
    // One unreadable blob must not hide the rest (or block deleting them).
    const results = await Promise.allSettled(jsons.map(readBooking));
    return results.flatMap((result, index) => {
      if (result.status === "rejected") {
        console.error(`Booking read failed: ${jsons[index].pathname}`, result.reason);
        return [];
      }
      const booking = result.value;
      return [{ ...booking, status: markers.get(booking.id)?.status ?? "new" }];
    });
  } catch (error) {
    console.error("Booking listing failed:", error);
    return null;
  }
}

export async function setBookingStatus(id: string, status: BookingStatus) {
  if (!ID_PATTERN.test(id)) return false;

  try {
    const blobs = await listBookingBlobs(id);
    if (!blobs.has("json")) return false;

    if (status !== "new") {
      await put(`${PREFIX}${id}.${status}`, status, {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "text/plain",
      });
    }
    const stale = [...blobs]
      .filter(([kind]) => kind !== "json" && kind !== status)
      .map(([, blob]) => blob.url);
    if (stale.length > 0) await del(stale);
    return true;
  } catch (error) {
    console.error("Booking status update failed:", error);
    return false;
  }
}

export async function deleteBooking(id: string) {
  if (!ID_PATTERN.test(id)) return false;

  try {
    const blobs = await listBookingBlobs(id);
    if (blobs.size === 0) return false;
    await del([...blobs.values()].map((blob) => blob.url));
    return true;
  } catch (error) {
    console.error("Booking deletion failed:", error);
    return false;
  }
}
