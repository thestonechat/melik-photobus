"use client";

import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { enUS } from "date-fns/locale/en-US";
import { ka } from "date-fns/locale/ka";
import { BookingCalendar } from "@/components/booking/BookingCalendar";
import { BookingForm } from "@/components/booking/BookingForm";
import { BookingSuccess } from "@/components/booking/BookingSuccess";
import { isSpinOnly } from "@/components/booking/bookingData";
import { useBookingForm } from "@/components/booking/useBookingForm";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function Booking() {
  const t = useTranslations("booking");
  const dfLocale = useLocale() === "ka" ? ka : enUS;
  const booking = useBookingForm();
  const { details, range, errors, submitted } = booking;
  const spinOnly = isSpinOnly(details.services);

  return (
    <section id="book" className="relative scroll-mt-20 overflow-hidden bg-paper py-24 sm:py-32">
      <span id="book-spin" className="absolute top-0 scroll-mt-20" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 top-12 h-104 w-104 bg-radial from-primary/25 to-transparent to-70%"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-36 bottom-12 h-96 w-96 bg-radial from-primary/20 to-transparent to-70%"
      />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow={t("eyebrow")}
          title={
            <>
              {spinOnly ? t("title1Spin") : t("title1")}
              <br />
              {t("title2")} <span className="text-primary-strong">{t("accent")}</span>
            </>
          }
          description={spinOnly ? t("descriptionSpin") : t("description")}
        />

        <div className="mt-14 grid grid-cols-1 items-start gap-8 lg:grid-cols-5">
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="lg:col-span-5"
              >
                <BookingSuccess details={details} range={range} dfLocale={dfLocale} onReset={booking.reset} />
              </motion.div>
            ) : (
              <motion.div
                key="booking"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="lg:col-span-2"
              >
                <BookingForm {...booking} />
              </motion.div>
            )}
          </AnimatePresence>

          {!submitted && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="lg:col-span-3"
            >
              <BookingCalendar range={range} onSelect={booking.selectRange} error={errors.date} dfLocale={dfLocale} />
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
