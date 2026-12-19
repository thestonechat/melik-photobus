import { createHash, createPublicKey, verify, type KeyObject } from "node:crypto";
import { put } from "@vercel/blob";
import { listAllBlobs } from "@/lib/photos";

// BOG's callback-signing public key, as published under "Callback-Signature" at
// https://api.bog.ge/docs/en/payments/standard-process/callback
// Set BOG_PUBLIC_KEY (PEM, "\n" escapes allowed) to override it if BOG rotates it.
const BOG_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu4RUyAw3+CdkS3ZNILQh
zHI9Hemo+vKB9U2BSabppkKjzjjkf+0Sm76hSMiu/HFtYhqWOESryoCDJoqffY0Q
1VNt25aTxbj068QNUtnxQ7KQVLA+pG0smf+EBWlS1vBEAFbIas9d8c9b9sSEkTrr
TYQ90WIM8bGB6S/KLVoT1a7SnzabjoLc5Qf/SLDG5fu8dH8zckyeYKdRKSBJKvhx
tcBuHV4f7qsynQT+f2UYbESX/TLHwT5qFWZDHZ0YUOUIvb8n7JujVSGZO9/+ll/g
4ZIWhC1MlJgPObDwRkRd8NFOopgxMcMsDIZIoLbWKhHVq67hdbwpAq9K9WMmEhPn
PwIDAQAB
-----END PUBLIC KEY-----`;

let publicKey: KeyObject | undefined;

function bogPublicKey() {
  publicKey ??= createPublicKey(
    process.env.BOG_PUBLIC_KEY?.replace(/\\n/g, "\n") || BOG_PUBLIC_KEY_PEM,
  );
  return publicKey;
}

/**
 * True when `signature` (base64, from the Callback-Signature header) is BOG's
 * SHA256withRSA signature of exactly these body bytes. Must run on the raw
 * body, before any JSON parsing.
 */
export function isValidBogSignature(body: Buffer, signature: string | null) {
  if (!signature) return false;
  try {
    return verify("sha256", body, bogPublicKey(), Buffer.from(signature.trim(), "base64"));
  } catch {
    return false;
  }
}

export interface BogPaymentEvent {
  event: string;
  requestTime: string | null;
  orderId: string;
  externalOrderId: string | null;
  status: string;
  requestAmount: string | null;
  transferAmount: string | null;
  refundAmount: string | null;
  currency: string | null;
}

const ORDER_ID_PATTERN = /^[0-9A-Za-z-]{1,64}$/;
const STATUS_PATTERN = /^[a-z_]{1,40}$/;

type Json = Record<string, unknown>;

function asObject(value: unknown): Json | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : null;
}

function asText(value: unknown): string | null {
  if (typeof value === "string") return value.slice(0, 200);
  if (typeof value === "number") return String(value);
  return null;
}

/**
 * The fields worth keeping from a verified callback. Card, payer and other
 * personal details are left out on purpose. Null when the body is not a BOG
 * payment notification.
 */
export function parseBogCallback(body: Buffer): BogPaymentEvent | null {
  let root: Json | null;
  try {
    root = asObject(JSON.parse(body.toString("utf8")));
  } catch {
    return null;
  }

  const order = asObject(root?.body);
  const orderId = asText(order?.order_id);
  const status = asText(asObject(order?.order_status)?.key);
  if (!root || !order || !orderId || !ORDER_ID_PATTERN.test(orderId)) return null;
  if (!status || !STATUS_PATTERN.test(status)) return null;

  const units = asObject(order.purchase_units);
  return {
    event: asText(root.event) ?? "unknown",
    requestTime: asText(root.zoned_request_time),
    orderId,
    externalOrderId: asText(order.external_order_id),
    status,
    requestAmount: asText(units?.request_amount),
    transferAmount: asText(units?.transfer_amount),
    refundAmount: asText(units?.refund_amount),
    currency: asText(units?.currency_code),
  };
}

/**
 * Stores a verified notification once, as payments/bog/<order>/<status>-<hash>.json.
 * BOG may resend the same notification, so the name depends only on the order,
 * its status and amounts: a repeat finds the file already there and changes
 * nothing. Returns "stored", "duplicate", or null when storage is unavailable.
 */
export async function recordBogPayment(event: BogPaymentEvent) {
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([event.status, event.transferAmount, event.refundAmount]))
    .digest("hex")
    .slice(0, 16);
  const pathname = `payments/bog/${event.orderId}/${event.status}-${fingerprint}.json`;
  const record = JSON.stringify({ ...event, receivedAt: new Date().toISOString() });

  try {
    await put(pathname, record, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return "stored" as const;
  } catch (error) {
    // allowOverwrite: false rejects a repeat. Tell that apart from an outage.
    try {
      const existing = await listAllBlobs(pathname);
      if (existing.some((blob) => blob.pathname === pathname)) return "duplicate" as const;
    } catch {}
    console.error("BOG payment record failed:", error);
    return null;
  }
}
