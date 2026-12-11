"use client";

import { useTranslations } from "next-intl";
import { isSameDay } from "date-fns";
import { AnimatePresence, motion } from "motion/react";
import { Mail, MapPin, PartyPopper, Phone, Send, Sparkles, User } from "lucide-react";
import { SparkleButton } from "@/components/ui/SparkleButton";
import { BOOKING_SERVICES } from "@/lib/bookingModel";
import { occasions } from "./bookingData";
import { CheckOption, FieldError, TextField, inputStyles } from "./fields";
import type { BookingFormState } from "./useBookingForm";

type BookingFormProps = Pick<
  BookingFormState,
  | "details"
  | "range"
  | "errors"
  | "submitting"
  | "sendFailed"
  | "setField"
  | "toggleService"
  | "toggleOccasion"
  | "submit"
>;

const legendStyles = "mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ink";

export function BookingForm({
  details,
  range,
  errors,
  submitting,
  sendFailed,
  setField,
  toggleService,
  toggleOccasion,
  submit,
}: BookingFormProps) {
  const t = useTranslations("booking");
  const otherSelected = details.occasions.includes("other");

  return (
    <form
      noValidate
      onSubmit={submit}
      className="rounded-[2rem] border-2 border-ink bg-primary-faint p-7 shadow-[6px_6px_0_0_var(--color-ink)] sm:p-9"
    >
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-display text-xl font-bold text-ink">{t("detailsTitle")}</h3>
        <span className="shrink-0 rounded-full border-2 border-ink bg-primary px-3 py-1 text-sm font-bold text-ink">
          {t("price")}
        </span>
      </div>
      <p className="mt-1 text-sm text-ink-muted">{t("requiredHint")}</p>

      <fieldset className="mt-6" aria-describedby={errors.services ? "services-error" : undefined}>
        <legend className={legendStyles}>
          <Sparkles className="h-4 w-4 text-primary-strong" />
          {t("service.label")} *
        </legend>
        <p className="mb-2 text-xs text-ink-muted">{t("service.hint")}</p>
        <div className="flex flex-wrap gap-2">
          {BOOKING_SERVICES.map((service) => (
            <CheckOption
              key={service}
              className="flex-1 basis-40"
              label={t(`service.${service}`)}
              checked={details.services.includes(service)}
              onChange={() => toggleService(service)}
            />
          ))}
        </div>
        <FieldError id="services-error">{errors.services}</FieldError>
      </fieldset>

      <div className="mt-5 space-y-5">
        <TextField
          id="name"
          type="text"
          autoComplete="name"
          icon={User}
          label={`${t("name")} *`}
          placeholder={t("namePlaceholder")}
          value={details.name}
          onChange={(value) => setField("name", value)}
          error={errors.name}
        />
        <TextField
          id="email"
          type="email"
          autoComplete="email"
          icon={Mail}
          label={`${t("email")} *`}
          placeholder={t("emailPlaceholder")}
          value={details.email}
          onChange={(value) => setField("email", value)}
          error={errors.email}
        />
        <TextField
          id="phone"
          type="tel"
          autoComplete="tel"
          icon={Phone}
          label={
            <>
              {t("phone")} <span className="font-medium text-ink-muted">{t("optional")}</span>
            </>
          }
          placeholder={t("phonePlaceholder")}
          value={details.phone}
          onChange={(value) => setField("phone", value)}
          error={errors.phone}
        />
        <TextField
          id="address"
          type="text"
          icon={MapPin}
          label={`${t("address")} *`}
          placeholder={t("addressPlaceholder")}
          value={details.address}
          onChange={(value) => setField("address", value)}
          error={errors.address}
        />

        <fieldset aria-describedby={errors.occasions ? "occasions-error" : undefined}>
          <legend className={legendStyles}>
            <PartyPopper className="h-4 w-4 text-primary-strong" />
            {t("eventType")} *
          </legend>
          <p className="mb-2 text-xs text-ink-muted">{t("occasion.hint")}</p>
          <div className="flex flex-wrap gap-2">
            {occasions.map((occasion) => (
              <CheckOption
                key={occasion}
                variant="chip"
                label={t(`occasion.${occasion}`)}
                checked={details.occasions.includes(occasion)}
                onChange={() => toggleOccasion(occasion)}
              />
            ))}
          </div>
          <FieldError id="occasions-error">{errors.occasions}</FieldError>
          <AnimatePresence initial={false}>
            {otherSelected && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <input
                  type="text"
                  aria-label={t("occasion.otherLabel")}
                  placeholder={t("occasion.otherPlaceholder")}
                  maxLength={100}
                  value={details.otherOccasion}
                  onChange={(e) => setField("otherOccasion", e.target.value)}
                  aria-invalid={errors.otherOccasion ? true : undefined}
                  aria-describedby={errors.otherOccasion ? "other-occasion-error" : undefined}
                  className={`mt-2 ${inputStyles}`}
                />
                <FieldError id="other-occasion-error">{errors.otherOccasion}</FieldError>
              </motion.div>
            )}
          </AnimatePresence>
        </fieldset>
      </div>

      <SparkleButton type="submit" disabled={submitting} className="mt-7 flex w-full px-6 py-3.5">
        <Send className="h-4 w-4" />
        {range?.from && range.to && !isSameDay(range.from, range.to) ? t("submitRange") : t("submitSingle")}
      </SparkleButton>

      {sendFailed && (
        <p role="alert" className="mt-4 text-center text-sm font-bold text-ink">
          {t("errors.send")}
        </p>
      )}

      <p className="mt-4 text-center text-xs text-ink-muted">{t("noPayment")}</p>
    </form>
  );
}
