import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { logout } from "@/app/[locale]/admin/actions";
import { BrandMark } from "@/components/ui/BrandMark";
import { AdminNav } from "./AdminNav";

export function AdminHeader() {
  const t = useTranslations("admin");

  return (
    <header className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-ink shadow-[2px_2px_0_0_var(--color-primary)]">
            <BrandMark fg="var(--color-primary)" bg="var(--color-ink)" className="h-7 w-7" />
          </span>
          <span className="font-display text-xl font-bold text-ink">
            {t("metaTitle")}
          </span>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-full border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold text-ink hover:bg-ink hover:text-paper"
          >
            <LogOut className="h-4 w-4" />
            {t("logout")}
          </button>
        </form>
      </div>
      <AdminNav />
    </header>
  );
}
