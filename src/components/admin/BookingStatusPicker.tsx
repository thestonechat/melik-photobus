"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { updateBookingStatus } from "@/app/[locale]/admin/actions";
import { BOOKING_STATUSES, type BookingStatus } from "@/lib/bookingModel";
import { cn } from "@/lib/utils";

export function BookingStatusPicker({ id, status }: { id: string; status: BookingStatus }) {
  const t = useTranslations("admin.status");
  const [shown, setShown] = useOptimistic(status);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const choose = (next: BookingStatus) =>
    startTransition(async () => {
      setShown(next);
      setFailed(!(await updateBookingStatus(id, next)));
    });

  return (
    <div>
      <div role="radiogroup" aria-label={t("label")} className="flex flex-wrap gap-1.5">
        {BOOKING_STATUSES.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={shown === option}
            disabled={pending}
            onClick={() => option !== shown && choose(option)}
            className={cn(
              "rounded-full border-2 border-ink px-3 py-1 text-xs font-bold text-ink transition-colors sm:text-sm",
              shown === option
                ? "bg-primary shadow-[2px_2px_0_0_var(--color-ink)]"
                : "bg-paper hover:bg-primary-soft",
            )}
          >
            {t(option)}
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert" className="mt-1.5 text-sm font-bold text-ink">
          {t("failed")}
        </p>
      )}
    </div>
  );
}
