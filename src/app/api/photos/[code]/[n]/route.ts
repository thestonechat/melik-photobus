import { getPhotoFile, normalizeCode } from "@/lib/photos";

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

// Not cached anywhere: every request re-checks expiry and revocation, so the
// cutoff is exact. A photo a browser already shows or saved stays with it.
const NO_STORE = "private, no-store";

function errorResponse(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": NO_STORE } });
}

/**
 * A guest's photo: /api/photos/<CODE>/<n>, n counting from 1. Served for 30
 * days from upload; 410 after that, 404 once revoked. Add ?download=1 to get it
 * as an attachment.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string; n: string }> },
) {
  const { code: rawCode, n: rawN } = await params;
  const code = normalizeCode(rawCode);
  const n = Number(rawN);
  if (!/^[1-9]\d{0,2}$/.test(rawN)) return errorResponse(404);

  const file = await getPhotoFile(code, n);
  if (!file) return errorResponse(503);
  if (file.status === "expired") return errorResponse(410);
  if (file.status === "missing") return errorResponse(404);

  const upstream = await fetch(file.url, { cache: "no-store" });
  if (!upstream.ok || !upstream.body) {
    // A blob deleted moments ago can still be listed for an instant.
    return errorResponse(upstream.status === 404 ? 404 : 502);
  }

  const headers = new Headers({
    "Content-Type": CONTENT_TYPES[file.extension] ?? "application/octet-stream",
    "Cache-Control": NO_STORE,
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  });
  const length = upstream.headers.get("content-length");
  if (length) headers.set("Content-Length", length);
  if (new URL(request.url).searchParams.has("download")) {
    headers.set(
      "Content-Disposition",
      `attachment; filename="photograph-${code}-${n}.${file.extension}"`,
    );
  }

  // Streamed, so the 4.5 MB function response limit does not apply.
  return new Response(upstream.body, { headers });
}
