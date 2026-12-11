"use client";

import { type CSSProperties, useRef, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useInView } from "motion/react";
import "@daypicker/react/style.css";
import { CalendarDays } from "lucide-react";
import type { Locale } from "date-fns";
import type { DateRange } from "react-day-picker";
import { formatRange } from "./bookingData";

/** The calendar's chunk is heavy and sits far below the fold: fetch it on approach. */
const DayPicker = dynamic(() => import("@daypicker/react").then((module) => module.DayPicker), {
  ssr: false,
  loading: () => <div className="h-85" />,
});
const CALENDAR_MARGIN = "800px";

/** Day cells shrink below 44px on narrow phones so the month fits its card (8.5rem = paddings + borders). */
const DAY_SIZE = "min(44px, calc((100vw - 8.5rem) / 7))";
const fluidDays = {
  "--rdp-day-width": DAY_SIZE,
  "--rdp-day-height": DAY_SIZE,
  "--rdp-day_button-width": `calc(${DAY_SIZE} - 2px)`,
  "--rdp-day_button-height": `calc(${DAY_SIZE} - 2px)`,
} as CSSProperties;

const today = new Date();
const subscribeToNothing = () => () => {};

interface BookingCalendarProps {
  range: DateRange | undefined;
  onSelect: (range: DateRange | undefined) => void;
  error?: string;
  dfLocale: Locale;
}

export function BookingCalendar({ range, onSelect, error, dfLocale }: BookingCalendarProps) {
  const t = useTranslations("booking");

  /** Null on the server: "today" must come from the visitor's clock, not the build's. */
  const clientToday = useSyncExternalStore(
    subscribeToNothing,
    () => today,
    () => null,
  );

  const calendarSlot = useRef<HTMLDivElement>(null);
  const calendarNear = useInView(calendarSlot, { once: true, margin: CALENDAR_MARGIN });

  const summaryDate = formatRange(range, dfLocale, true);
  const shortDate = formatRange(range, dfLocale, false);

  return (
    <div className="rounded-[2rem] border-2 border-ink bg-white p-5 shadow-[6px_6px_0_0_var(--color-ink)] sm:p-9">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-display text-xl font-bold text-ink">{t("calendarTitle")}</h3>
        <span className="flex items-center gap-2 rounded-full border-2 border-ink bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">
          <CalendarDays className="h-3.5 w-3.5" />
          {shortDate ?? t("pickDays")}
        </span>
      </div>

      <div ref={calendarSlot} className="mt-5 flex justify-center">
        {clientToday && calendarNear ? (
          <DayPicker
            mode="range"
            selected={range}
            onSelect={onSelect}
            disabled={{ before: clientToday }}
            locale={dfLocale}
            labels={{
              labelPrevious: () => t("prevMonth"),
              labelNext: () => t("nextMonth"),
            }}
            animate
            defaultMonth={clientToday}
            modifiersClassNames={{ today: "today" }}
            style={fluidDays}
          />
        ) : (
          <div className="h-85" />
        )}
      </div>

      <AnimatePresence>
        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 overflow-hidden text-center text-xs font-bold text-ink"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {summaryDate && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mt-5 rounded-2xl border-2 border-dashed border-ink/30 bg-primary-faint p-4 text-center text-sm font-semibold text-ink"
          >
            {t("viewingPrefix")} <strong className="text-primary-strong">{summaryDate}</strong>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
