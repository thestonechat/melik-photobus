import { NextResponse } from "next/server";
import { hasBearerSecret } from "@/lib/bearerAuth";
import { deleteExpiredSessions } from "@/lib/photos";

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Deletes booth sessions older than 30 days. Vercel Cron calls this daily (see
 * vercel.json) with "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(request: Request) {
  if (!hasBearerSecret(request, "CRON_SECRET")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const deleted = await deleteExpiredSessions();
  if (!deleted) {
    return NextResponse.json(
      { error: "storage_unavailable" },
      { status: 503, headers: NO_STORE },
    );
  }
  return NextResponse.json({ deleted }, { headers: NO_STORE });
}
