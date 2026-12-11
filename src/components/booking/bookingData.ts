import { format, isSameDay, isSameMonth, isSameYear } from "date-fns";
import type { Locale } from "date-fns";
import type { DateRange } from "react-day-picker";
import type { BookingService } from "@/lib/bookingModel";

export const occasions = ["wedding", "birthday", "corporate", "festival", "other"] as const;
export type Occasion = (typeof occasions)[number];

/** English on purpose: the team reads every request in the same language, whatever the site locale. */
const OCCASION_NAMES: Record<Occasion, string> = {
  wedding: "Wedding",
  birthday: "Birthday",
  corporate: "Corporate event",
  festival: "Festival",
  other: "Other",
};

export interface BookingDetails {
  services: BookingService[];
  name: string;
  email: string;
  phone: string;
  address: string;
  occasions: Occasion[];
  otherOccasion: string;
}

export type BookingTextField = "name" | "email" | "phone" | "address" | "otherOccasion";
export type BookingErrors = Partial<Record<BookingTextField | "services" | "occasions" | "date", string>>;

export const initialDetails: BookingDetails = {
  services: ["bus"],
  name: "",
  email: "",
  phone: "",
  address: "",
  occasions: [],
  otherOccasion: "",
};

/** Spin-only requests get the spin copy; anything involving the bus gets the bus copy. */
export function isSpinOnly(selected: readonly BookingService[]): boolean {
  return selected.length === 1 && selected[0] === "spin";
}

/** Flips `item` in `selected`, keeping the canonical order of `options`. */
export function toggleOption<T extends string>(options: readonly T[], selected: T[], item: T): T[] {
  return options.filter((option) => (option === item) !== selected.includes(option));
}

/** The occasion line the team receives, e.g. "Wedding, Other: graduation". */
export function describeOccasions({ occasions: picked, otherOccasion }: BookingDetails): string {
  return picked
    .map((occasion) =>
      occasion === "other" ? `${OCCASION_NAMES.other}: ${otherOccasion.trim()}` : OCCASION_NAMES[occasion],
    )
    .join(", ");
}

export function formatRange(range: DateRange | undefined, dfLocale: Locale, full = false): string | null {
  if (!range?.from) return null;
  const from = range.from;
  const to = range.to && !isSameDay(range.from, range.to) ? range.to : null;
  const fmt = (date: Date, pattern: string) => format(date, pattern, { locale: dfLocale });

  if (!to) return fmt(from, full ? "EEEE, d MMMM yyyy" : "d MMM yyyy");
  if (isSameMonth(from, to)) return `${fmt(from, "d")} – ${fmt(to, full ? "d MMMM yyyy" : "d MMM yyyy")}`;
  if (isSameYear(from, to)) {
    const left = full ? "d MMMM" : "d MMM";
    return `${fmt(from, left)} – ${fmt(to, `${left} yyyy`)}`;
  }
  return `${fmt(from, "d MMM yyyy")} – ${fmt(to, "d MMM yyyy")}`;
}
