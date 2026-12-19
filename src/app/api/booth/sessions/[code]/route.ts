import { NextResponse } from "next/server";
import { isBoothRequest } from "@/lib/bearerAuth";
import { deleteGallery, normalizeCode } from "@/lib/photos";

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Revokes a session: deletes its stored photos, which also takes its guest
 * page down. Safe to repeat: a session that is already gone returns 404.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  if (!isBoothRequest(request)) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: { ...NO_STORE, "WWW-Authenticate": "Bearer" } },
    );
  }

  const code = normalizeCode((await params).code);
  const deleted = await deleteGallery(code);

  if (deleted === null) {
    return NextResponse.json(
      { error: "storage_unavailable" },
      { status: 503, headers: NO_STORE },
    );
  }
  if (deleted === 0) {
    return NextResponse.json(
      { code, error: "not_found" },
      { status: 404, headers: NO_STORE },
    );
  }
  return NextResponse.json(
    { code, revoked: true, deletedPhotos: deleted },
    { headers: NO_STORE },
  );
}
