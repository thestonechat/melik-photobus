import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingCard } from "@/components/admin/BookingCard";
import { Notice } from "@/components/admin/Notice";
import type { Locale } from "@/i18n/routing";
import { requireAdmin } from "@/lib/adminAuth";
import { listBookings } from "@/lib/bookings";

export default async function AdminBookingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  await requireAdmin(locale as Locale);

  const t = await getTranslations("admin");
  const bookings = await listBookings();

  if (!bookings) return <Notice>{t("storageError")}</Notice>;
  if (bookings.length === 0) return <Notice>{t("bookings.empty")}</Notice>;

  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <BookingCard key={booking.id} booking={booking} />
      ))}
    </div>
  );
}
