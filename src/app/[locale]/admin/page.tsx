import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CalendarDays, Images, Inbox, Camera } from "lucide-react";
import { BookingCard } from "@/components/admin/BookingCard";
import { Notice } from "@/components/admin/Notice";
import { StatCard } from "@/components/admin/StatCard";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { requireAdmin } from "@/lib/adminAuth";
import { listBookings } from "@/lib/bookings";
import { listGalleries } from "@/lib/photos";

const RECENT_COUNT = 3;

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  await requireAdmin(locale as Locale);

  const t = await getTranslations("admin");
  const [bookings, galleries] = await Promise.all([listBookings(), listGalleries()]);
  if (!bookings || !galleries) return <Notice>{t("storageError")}</Notice>;

  const newCount = bookings.filter((booking) => booking.status === "new").length;
  const photoCount = galleries.reduce((sum, gallery) => sum + gallery.photoCount, 0);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard Icon={Inbox} label={t("overview.newBookings")} value={newCount} highlight={newCount > 0} />
        <StatCard Icon={CalendarDays} label={t("overview.bookings")} value={bookings.length} />
        <StatCard Icon={Images} label={t("overview.galleries")} value={galleries.length} />
        <StatCard Icon={Camera} label={t("overview.photos")} value={photoCount} />
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-ink">{t("overview.recent")}</h2>
          <Link
            href="/admin/bookings"
            className="flex items-center gap-1 text-sm font-bold text-ink underline decoration-primary-strong decoration-2 underline-offset-4"
          >
            {t("overview.viewAll")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {bookings.length === 0 ? (
          <Notice>{t("bookings.empty")}</Notice>
        ) : (
          bookings.slice(0, RECENT_COUNT).map((booking) => <BookingCard key={booking.id} booking={booking} />)
        )}
      </section>
    </div>
  );
}
