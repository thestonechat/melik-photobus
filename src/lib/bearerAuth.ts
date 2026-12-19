import { createHash, timingSafeEqual } from "node:crypto";

function sha256(value: string) {
  return createHash("sha256").update(value).digest();
}

/**
 * True when the request carries "Authorization: Bearer <secret>" for the
 * secret in the named environment variable. An unset secret rejects every
 * request. Hashing first gives both sides the same length for timingSafeEqual.
 */
export function hasBearerSecret(request: Request, envName: string) {
  const secret = process.env[envName];
  if (!secret) {
    console.error(`${envName} is not set: rejecting the request`);
    return false;
  }
  const header = request.headers.get("authorization") ?? "";
  return timingSafeEqual(sha256(header), sha256(`Bearer ${secret}`));
}

export function isBoothRequest(request: Request) {
  return hasBearerSecret(request, "BOOTH_API_KEY");
}
