import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminHeader } from "@/components/admin/AdminHeader";
import type { Locale } from "@/i18n/routing";
import { isAdmin } from "@/lib/adminAuth";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "admin" });
  return {
    title: `${t("metaTitle")} | Photograph`,
    robots: { index: false, follow: false },
  };
}

// The header is cosmetic: each page and action does its own auth check.
export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  return (
    <main className="mx-auto min-h-svh max-w-5xl space-y-6 px-4 py-6 sm:px-8">
      {(await isAdmin()) && <AdminHeader />}
      {children}
    </main>
  );
}
