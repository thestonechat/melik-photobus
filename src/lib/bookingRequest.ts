"use server";

import {
  isBookingService,
  MAX_FIELD_LENGTH,
  SERVICE_NAMES,
  type BookingRequest,
} from "@/lib/bookingModel";
import { saveBooking } from "@/lib/bookings";

export type { BookingRequest, BookingService } from "@/lib/bookingModel";

const RESEND_URL = "https://api.resend.com/emails";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[\d\s+\-()]{1,40}$/;

/** The trimmed request, or null when anything is missing or malformed. */
function normalize(request: BookingRequest): BookingRequest | null {
  const services = request?.services;
  if (
    !Array.isArray(services) ||
    services.length < 1 ||
    services.length > 2 ||
    new Set(services).size !== services.length ||
    !services.every(isBookingService)
  ) {
    return null;
  }

  const fields = {
    name: request.name,
    email: request.email,
    address: request.address,
    eventType: request.eventType,
    dates: request.dates,
    phone: request.phone,
  };
  if (!Object.values(fields).every((value) => typeof value === "string")) {
    return null;
  }

  // Every field is a single line: collapsing whitespace keeps newlines out of the email subject.
  const trimmed = Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, value.replace(/\s+/g, " ").trim()]),
  ) as typeof fields;
  const { phone, ...required } = trimmed;

  const valid =
    Object.values(required).every(
      (value) => value.length > 0 && value.length <= MAX_FIELD_LENGTH,
    ) &&
    EMAIL_PATTERN.test(required.email) &&
    (phone === "" || PHONE_PATTERN.test(phone));

  return valid ? { services: [...services], ...trimmed } : null;
}

/** Emails the request to the team, with Reply-To set so they can answer the customer directly. */
async function emailBooking(request: BookingRequest) {
  const { RESEND_API_KEY, BOOKING_EMAIL_TO, BOOKING_EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !BOOKING_EMAIL_TO || !BOOKING_EMAIL_FROM) return false;

  const services = request.services.map((service) => SERVICE_NAMES[service]).join(" + ");
  const response = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: BOOKING_EMAIL_FROM,
      to: BOOKING_EMAIL_TO,
      reply_to: request.email,
      subject: `${services} request: ${request.dates}`,
      text: [
        `Services: ${services}`,
        `Name: ${request.name}`,
        `Email: ${request.email}`,
        `Phone: ${request.phone || "-"}`,
        `Dates: ${request.dates}`,
        `Venue: ${request.address}`,
        `Occasion: ${request.eventType}`,
      ].join("\n"),
    }),
  }).catch(() => null);

  return response?.ok ?? false;
}

/**
 * Stores the request for the admin panel, then emails it when Resend is
 * configured. Succeeds if either one worked, so nothing is lost.
 */
export async function sendBookingRequest(request: BookingRequest): Promise<boolean> {
  const booking = normalize(request);
  if (!booking) return false;

  const [stored, emailed] = await Promise.all([
    saveBooking(booking),
    emailBooking(booking),
  ]);
  return stored || emailed;
}
