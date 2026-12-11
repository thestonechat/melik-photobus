// Client-safe booking types and constants, shared by the form, the server
// action and the admin panel. Keep this file free of server-only imports.

/** Longest accepted value for any booking text field. */
export const MAX_FIELD_LENGTH = 500;

export const BOOKING_SERVICES = ["bus", "spin"] as const;
export type BookingService = (typeof BOOKING_SERVICES)[number];

/** English names, used in notification emails. */
export const SERVICE_NAMES: Record<BookingService, string> = {
  bus: "Photo bus",
  spin: "360 Spin",
};

export const BOOKING_STATUSES = ["new", "contacted", "done"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface BookingRequest {
  services: BookingService[];
  name: string;
  email: string;
  /** Optional: may be "". */
  phone: string;
  address: string;
  eventType: string;
  /** Human-readable English date or range, e.g. "Saturday, 12 December 2026". */
  dates: string;
}

export interface Booking extends BookingRequest {
  id: string;
  createdAt: string;
  status: BookingStatus;
}

export function isBookingService(value: unknown): value is BookingService {
  return BOOKING_SERVICES.includes(value as BookingService);
}

export function isBookingStatus(value: unknown): value is BookingStatus {
  return BOOKING_STATUSES.includes(value as BookingStatus);
}
