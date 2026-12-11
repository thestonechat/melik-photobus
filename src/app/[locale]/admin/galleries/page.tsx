import { getTranslations, setRequestLocale } from "next-intl/server";
import { GalleryCard } from "@/components/admin/GalleryCard";
import { Notice } from "@/components/admin/Notice";
import type { Locale } from "@/i18n/routing";
import { requireAdmin } from "@/lib/adminAuth";
import { listGalleries } from "@/lib/photos";

export default async function AdminGalleriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  await requireAdmin(locale as Locale);

  const t = await getTranslations("admin");
  const galleries = await listGalleries();

  if (!galleries) return <Notice>{t("storageError")}</Notice>;
  if (galleries.length === 0) return <Notice>{t("galleries.empty")}</Notice>;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {galleries.map((gallery) => (
        <GalleryCard key={gallery.code} gallery={gallery} />
      ))}
    </div>
  );
}
