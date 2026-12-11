import { getTranslations, setRequestLocale } from "next-intl/server";
import { LockKeyhole } from "lucide-react";
import { LoginForm } from "@/components/admin/LoginForm";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { isAdmin, isAdminEnabled } from "@/lib/adminAuth";

export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  if (await isAdmin()) redirect({ href: "/admin", locale: locale as Locale });

  const t = await getTranslations("admin.login");

  return (
    <div className="mx-auto mt-[12vh] max-w-sm rounded-2xl border-2 border-ink bg-paper p-6 shadow-[4px_4px_0_0_var(--color-ink)]">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-primary">
        <LockKeyhole className="h-5 w-5 text-ink" />
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink">{t("title")}</h1>
      <div className="mt-5">
        {isAdminEnabled() ? (
          <LoginForm />
        ) : (
          <p role="alert" className="text-sm font-semibold text-ink-soft">
            {t("disabled")}
          </p>
        )}
      </div>
    </div>
  );
}
