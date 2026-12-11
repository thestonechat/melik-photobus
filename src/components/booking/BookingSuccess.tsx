"use client";

import { useTranslations } from "next-intl";
import { CalendarDays, Check, MapPin, PartyPopper, Phone, Sparkles, type LucideIcon } from "lucide-react";
import type { Locale } from "date-fns";
import type { DateRange } from "react-day-picker";
import { type BookingDetails, formatRange, isSpinOnly } from "./bookingData";

interface BookingSuccessProps {
  details: BookingDetails;
  range: DateRange | undefined;
  dfLocale: Locale;
  onReset: () => void;
}

export function BookingSuccess({ details, range, dfLocale, onReset }: BookingSuccessProps) {
  const t = useTranslations("booking");
  const spinOnly = isSpinOnly(details.services);
  const phone = details.phone.trim();

  const summary: [LucideIcon, string][] = [
    [Sparkles, details.services.map((service) => t(`service.${service}`)).join(", ")],
    [CalendarDays, formatRange(range, dfLocale, true) ?? t("success.dateFallback")],
    [MapPin, details.address.trim()],
    [
      PartyPopper,
      details.occasions
        .map((occasion) => (occasion === "other" ? details.otherOccasion.trim() : t(`occasion.${occasion}`)))
        .join(", "),
    ],
  ];
  if (phone) summary.push([Phone, phone]);

  return (
    <div className="mx-auto max-w-xl rounded-[2rem] border-2 border-ink bg-primary p-10 text-center shadow-[8px_8px_0_0_var(--color-ink)]">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-ink bg-white shadow-[3px_3px_0_0_var(--color-ink)]">
        <Check className="h-8 w-8 text-ink" />
      </span>
      <h3 className="mt-6 font-display text-3xl font-bold text-ink">{t("success.title")}</h3>
      <p className="mt-3 text-ink/70">{t("success.thanks", { name: details.name.trim() })}</p>
      <ul className="mx-auto mt-6 max-w-sm space-y-2 rounded-2xl border-2 border-ink bg-white/70 p-5 text-left text-sm font-semibold text-ink backdrop-blur-sm">
        {summary.map(([Icon, text], index) => (
          <li key={index} className="flex items-start gap-3">
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 wrap-break-word">{text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm font-medium text-ink/70">
        {t(spinOnly ? "success.confirmSpin" : "success.confirm", { email: details.email.trim() })}
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-7 rounded-full border-2 border-ink bg-white px-6 py-2.5 text-sm font-bold text-ink shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink hover:text-primary"
      >
        {t("success.another")}
      </button>
    </div>
  );
}
