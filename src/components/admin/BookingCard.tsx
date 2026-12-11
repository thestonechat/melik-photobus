import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, Mail, MapPin, PartyPopper, Phone, type LucideIcon } from "lucide-react";
import { removeBooking } from "@/app/[locale]/admin/actions";
import type { Booking } from "@/lib/bookingModel";
import { cn } from "@/lib/utils";
import { BookingStatusPicker } from "./BookingStatusPicker";
import { ConfirmDelete } from "./ConfirmDelete";
import { formatDateTime } from "./formatDateTime";

function Detail({ Icon, label, children }: { Icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</dt>
        <dd className="break-words text-sm text-ink">{children}</dd>
      </div>
    </div>
  );
}

const linkStyles = "font-semibold underline decoration-primary-strong decoration-2 underline-offset-2 hover:bg-primary-soft";

export function BookingCard({ booking }: { booking: Booking }) {
  const t = useTranslations("admin");
  const locale = useLocale();

  return (
    <article
      className={cn(
        "space-y-4 rounded-2xl border-2 border-ink p-4 shadow-[3px_3px_0_0_var(--color-ink)] sm:p-5",
        booking.status === "new" ? "bg-primary-faint" : "bg-paper",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {booking.services.map((service) => (
            <span key={service} className="rounded-full border-2 border-ink bg-primary px-2.5 py-0.5 text-xs font-bold text-ink">
              {t(`services.${service}`)}
            </span>
          ))}
        </div>
        <time dateTime={booking.createdAt} className="text-xs font-semibold text-ink-muted">
          {t("bookings.received", { time: formatDateTime(booking.createdAt, locale) })}
        </time>
      </div>

      <div>
        <h3 className="font-display text-xl font-bold text-ink">{booking.name}</h3>
        <p className="mt-1 flex items-start gap-2 text-sm font-bold text-ink">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-label={t("bookings.dates")} />
          {booking.dates}
        </p>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        <Detail Icon={Mail} label={t("bookings.email")}>
          <a href={`mailto:${booking.email}`} className={linkStyles}>
            {booking.email}
          </a>
        </Detail>
        {booking.phone && (
          <Detail Icon={Phone} label={t("bookings.phone")}>
            <a href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`} className={linkStyles}>
              {booking.phone}
            </a>
          </Detail>
        )}
        <Detail Icon={MapPin} label={t("bookings.venue")}>
          {booking.address}
        </Detail>
        <Detail Icon={PartyPopper} label={t("bookings.occasion")}>
          {booking.eventType}
        </Detail>
      </dl>

      <div className="flex flex-wrap items-start justify-between gap-3 border-t-2 border-ink/10 pt-4">
        <BookingStatusPicker id={booking.id} status={booking.status} />
        <ConfirmDelete
          action={removeBooking.bind(null, booking.id)}
          prompt={t("confirm.booking")}
          label={t("confirm.delete")}
        />
      </div>
    </article>
  );
}
