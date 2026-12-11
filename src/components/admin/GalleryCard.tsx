import { useLocale, useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Gallery } from "@/lib/photos";
import { formatDateTime } from "./formatDateTime";

export function GalleryCard({ gallery }: { gallery: Gallery }) {
  const t = useTranslations("admin.galleries");
  const locale = useLocale();

  return (
    <article className="overflow-hidden rounded-2xl border-2 border-ink bg-paper shadow-[3px_3px_0_0_var(--color-ink)]">
      <Link href={`/admin/galleries/${gallery.code}`} className="group block">
        <div className="aspect-[4/3] overflow-hidden border-b-2 border-ink bg-primary-faint">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={gallery.thumbnailUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        </div>
        <div className="p-3">
          <p className="font-mono text-lg font-bold tracking-widest text-ink">{gallery.code}</p>
          <p className="text-sm font-semibold text-ink-soft">
            {t("photoCount", { count: gallery.photoCount })}
          </p>
          <p className="text-xs text-ink-muted">
            {t("firstUpload", { time: formatDateTime(gallery.firstUploadAt, locale) })}
          </p>
        </div>
      </Link>
      <a
        href={`/${locale}/p/${gallery.code}`}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-1.5 border-t-2 border-ink px-3 py-2 text-sm font-bold text-ink hover:bg-primary-soft"
      >
        <ExternalLink className="h-4 w-4" />
        {t("guestPage")}
      </a>
    </article>
  );
}
