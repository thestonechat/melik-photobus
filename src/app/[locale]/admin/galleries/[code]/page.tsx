import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { Notice } from "@/components/admin/Notice";
import { PhotoGrid } from "@/components/pictures/PhotoGrid";
import { removeGallery } from "@/app/[locale]/admin/actions";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionPhotos, normalizeCode } from "@/lib/photos";

export default async function AdminGalleryPage({
  params,
}: {
  params: Promise<{ locale: string; code: string }>;
}) {
  const { locale, code: rawCode } = await params;
  setRequestLocale(locale as Locale);
  await requireAdmin(locale as Locale);

  const t = await getTranslations("admin");
  const code = normalizeCode(rawCode);
  const photos = await getSessionPhotos(code);

  return (
    <div className="space-y-5">
      <Link
        href="/admin/galleries"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-ink underline decoration-primary-strong decoration-2 underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("galleries.back")}
      </Link>

      {!photos ? (
        <Notice>{t("storageError")}</Notice>
      ) : photos.length === 0 ? (
        <Notice>{t("galleries.notFound")}</Notice>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-mono text-3xl font-bold tracking-widest text-ink">{code}</h1>
              <p className="text-sm font-semibold text-ink-soft">
                {t("galleries.photoCount", { count: photos.length })}
              </p>
            </div>
            <a
              href={`/${locale}/p/${code}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full border-2 border-ink bg-primary px-3 py-1.5 text-sm font-bold text-ink shadow-[2px_2px_0_0_var(--color-ink)] hover:bg-primary-strong"
            >
              <ExternalLink className="h-4 w-4" />
              {t("galleries.guestPage")}
            </a>
          </div>
          <ConfirmDelete
            action={removeGallery.bind(null, code)}
            prompt={t("confirm.gallery", { count: photos.length })}
            label={t("galleries.delete")}
          />
          <PhotoGrid photos={photos} />
        </>
      )}
    </div>
  );
}
