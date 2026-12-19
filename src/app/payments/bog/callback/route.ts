import { NextResponse } from "next/server";
import { isValidBogSignature, parseBogCallback, recordBogPayment } from "@/lib/bogCallback";

// BOG's payment notifications for the photo booth. The kiosk confirms every
// payment with BOG itself before unlocking capture, so this endpoint only
// verifies and records; it unlocks nothing. Lives outside /[locale] and is
// excluded from the locale proxy so BOG's POST is never redirected.

const MAX_BODY_BYTES = 64 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

function reply(status: number, body: object) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(request: Request) {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return reply(413, { error: "payload_too_large" });

  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > MAX_BODY_BYTES) return reply(413, { error: "payload_too_large" });

  // Verify the exact bytes BOG signed, before parsing.
  if (!isValidBogSignature(body, request.headers.get("callback-signature"))) {
    console.warn("BOG callback rejected: missing or invalid signature");
    return reply(401, { error: "invalid_signature" });
  }

  const event = parseBogCallback(body);
  if (!event) {
    console.error("BOG callback: signed but not a payment notification");
    return reply(400, { error: "invalid_request" });
  }

  const result = await recordBogPayment(event);
  if (!result) return reply(503, { error: "storage_unavailable" });

  console.info(
    `BOG callback ${result}: order ${event.orderId} ${event.status} ${event.transferAmount ?? event.requestAmount ?? "?"} ${event.currency ?? ""}`,
  );
  return reply(200, { ok: true, duplicate: result === "duplicate" });
}
