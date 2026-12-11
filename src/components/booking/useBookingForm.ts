"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { enUS } from "date-fns/locale/en-US";
import type { DateRange } from "react-day-picker";
import { BOOKING_SERVICES, type BookingService } from "@/lib/bookingModel";
import { sendBookingRequest } from "@/lib/bookingRequest";
import {
  type BookingDetails,
  type BookingErrors,
  type BookingTextField,
  type Occasion,
  describeOccasions,
  formatRange,
  initialDetails,
  occasions,
  toggleOption,
} from "./bookingData";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s()-]{6,20}$/;
/** Long enough for the submit button's sparkle burst to play before the form swaps out. */
const SUCCESS_DELAY_MS = 450;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function useBookingForm() {
  const t = useTranslations("booking");
  const [details, setDetails] = useState<BookingDetails>(initialDetails);
  const [range, setRange] = useState<DateRange | undefined>(undefined);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  /** The Spin section links to #book-spin: arrive with only the spin selected. */
  useEffect(() => {
    const syncService = () => {
      if (window.location.hash === "#book-spin") setDetails((d) => ({ ...d, services: ["spin"] }));
    };
    syncService();
    window.addEventListener("hashchange", syncService);
    return () => window.removeEventListener("hashchange", syncService);
  }, []);

  const clearError = (key: keyof BookingErrors) => setErrors((e) => ({ ...e, [key]: undefined }));

  const setField = (field: BookingTextField, value: string) => {
    setDetails((d) => ({ ...d, [field]: value }));
    clearError(field);
  };

  const toggleService = (service: BookingService) => {
    setDetails((d) => ({ ...d, services: toggleOption(BOOKING_SERVICES, d.services, service) }));
    clearError("services");
  };

  const toggleOccasion = (occasion: Occasion) => {
    setDetails((d) => ({ ...d, occasions: toggleOption(occasions, d.occasions, occasion) }));
    clearError("occasions");
    if (occasion === "other") clearError("otherOccasion");
  };

  const selectRange = (next: DateRange | undefined) => {
    setRange(next);
    clearError("date");
  };

  const validate = (): BookingErrors => {
    const next: BookingErrors = {};
    const email = details.email.trim();
    const phone = details.phone.trim();
    if (details.services.length === 0) next.services = t("errors.services");
    if (!details.name.trim()) next.name = t("errors.name");
    if (!email) next.email = t("errors.email");
    else if (!EMAIL_PATTERN.test(email)) next.email = t("errors.emailInvalid");
    if (phone && !PHONE_PATTERN.test(phone)) next.phone = t("errors.phoneInvalid");
    if (!details.address.trim()) next.address = t("errors.address");
    if (details.occasions.length === 0) next.occasions = t("errors.occasions");
    else if (details.occasions.includes("other") && !details.otherOccasion.trim()) {
      next.otherOccasion = t("errors.otherOccasion");
    }
    if (!range?.from) next.date = t("errors.date");
    return next;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setSendFailed(false);
    const [sent] = await Promise.all([
      sendBookingRequest({
        services: details.services,
        name: details.name.trim(),
        email: details.email.trim(),
        phone: details.phone.trim(),
        address: details.address.trim(),
        eventType: describeOccasions(details),
        dates: formatRange(range, enUS, true) ?? "",
      }).catch(() => false),
      wait(SUCCESS_DELAY_MS),
    ]);
    setSubmitting(false);
    if (sent) setSubmitted(true);
    else setSendFailed(true);
  };

  const reset = () => {
    setDetails((d) => ({ ...initialDetails, services: d.services }));
    setRange(undefined);
    setErrors({});
    setSubmitted(false);
    setSendFailed(false);
  };

  return {
    details,
    range,
    errors,
    submitting,
    submitted,
    sendFailed,
    setField,
    toggleService,
    toggleOccasion,
    selectRange,
    submit,
    reset,
  };
}

export type BookingFormState = ReturnType<typeof useBookingForm>;
