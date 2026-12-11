"use client";

import { useTranslations } from "next-intl";
import { CalendarDays, Images, LayoutDashboard } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", key: "overview", Icon: LayoutDashboard },
  { href: "/admin/bookings", key: "bookings", Icon: CalendarDays },
  { href: "/admin/galleries", key: "galleries", Icon: Images },
] as const;

export function AdminNav() {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="grid grid-cols-3 gap-2 sm:flex">
      {TABS.map(({ href, key, Icon }) => {
        const active =
          href === "/admin" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center justify-center gap-2 rounded-full border-2 border-ink px-2 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm",
              active
                ? "bg-primary shadow-[3px_3px_0_0_var(--color-ink)]"
                : "bg-paper hover:bg-primary-soft",
            )}
          >
            <Icon className="hidden h-4 w-4 sm:block" />
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
