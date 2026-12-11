import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

const COOKIE_NAME = "photograph_admin";
const SESSION_LABEL = "photograph-admin-session-v1";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export function isAdminEnabled() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

// The session value is derived from the password, so changing ADMIN_PASSWORD
// invalidates every existing session at once.
function sessionToken(password: string) {
  return createHmac("sha256", password).update(SESSION_LABEL).digest("hex");
}

// Hashing first gives both sides the same length, which timingSafeEqual needs.
function safeEqual(a: string, b: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export async function isAdmin() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  return value !== undefined && safeEqual(value, sessionToken(password));
}

/** Server components and actions call this first; it never returns for guests. */
export async function requireAdmin(locale: Locale) {
  if (!(await isAdmin())) redirect({ href: "/admin/login", locale });
}

/** Starts a session when the password matches. Only callable from server actions. */
export async function signIn(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !safeEqual(password, expected)) return false;

  (await cookies()).set(COOKIE_NAME, sessionToken(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return true;
}

export async function signOut() {
  (await cookies()).delete(COOKIE_NAME);
}
