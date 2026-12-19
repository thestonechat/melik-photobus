import { NextResponse } from "next/server";
import { lookupPhotos, normalizeCode } from "@/lib/photos";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const key = normalizeCode(code);
  const result = await lookupPhotos(key);

  if (!result) {
    return NextResponse.json(
      { code: key, photos: [], error: "storage_unavailable" },
      { status: 503, headers },
    );
  }
  if (result.status === "expired") {
    return NextResponse.json(
      { code: key, photos: [], error: "expired", expiresAt: result.expiresAt },
      { status: 410, headers },
    );
  }
  if (result.status === "missing") {
    return NextResponse.json({ code: key, photos: [] }, { status: 404, headers });
  }
  return NextResponse.json(
    { code: key, photos: result.photos, expiresAt: result.expiresAt },
    { headers },
  );
}
