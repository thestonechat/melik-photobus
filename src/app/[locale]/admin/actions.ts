"use server";

import { refresh } from "next/cache";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { requireAdmin, signIn, signOut } from "@/lib/adminAuth";
import { isBookingStatus } from "@/lib/bookingModel";
import { deleteBooking, setBookingStatus } from "@/lib/bookings";
import { deleteGallery } from "@/lib/photos";

const FAILED_LOGIN_DELAY_MS = 1000;

export type LoginState = { error: "invalid" } | null;

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const password = formData.get("password");
  if (typeof password !== "string" || !(await signIn(password))) {
    // Slows down password guessing; a Firewall rate limit is the real guard.
    await new Promise((resolve) => setTimeout(resolve, FAILED_LOGIN_DELAY_MS));
    return { error: "invalid" };
  }
  redirect({ href: "/admin", locale: await getLocale() });
  return null;
}

export async function logout() {
  await signOut();
  redirect({ href: "/admin/login", locale: await getLocale() });
}

// Every mutation re-checks the session: server actions are public endpoints.

export async function updateBookingStatus(id: string, status: string) {
  await requireAdmin(await getLocale());
  const updated = isBookingStatus(status) && (await setBookingStatus(id, status));
  if (updated) refresh();
  return updated;
}

export async function removeBooking(id: string) {
  await requireAdmin(await getLocale());
  const deleted = await deleteBooking(id);
  if (deleted) refresh();
  return deleted;
}

export async function removeGallery(code: string) {
  const locale = await getLocale();
  await requireAdmin(locale);
  if (!(await deleteGallery(code))) return false;
  redirect({ href: "/admin/galleries", locale });
  return true;
}
