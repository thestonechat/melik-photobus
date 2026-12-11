"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { LocaleSwitcher } from "@/components/ui/LocaleSwitcher";
import { SectionLink } from "@/components/ui/SectionLink";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const sections = [
  { key: "pictures", href: "/#pictures" },
  { key: "gallery", href: "/#gallery" },
  { key: "spin", href: "/#spin" },
  { key: "book", href: "/#book" },
] as const;

function NavLinks({
  className,
  onNavigate,
}: {
  className: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");
  return (
    <>
      <Link href="/company" onClick={onNavigate} className={className}>
        {t("company")}
      </Link>
      {sections.map((section) => (
        <SectionLink
          key={section.href}
          href={section.href}
          onClick={onNavigate}
          className={className}
        >
          {t(section.key)}
        </SectionLink>
      ))}
    </>
  );
}

export function Navbar() {
  const t = useTranslations("nav");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 animate-drop-in transition-colors duration-300",
        scrolled
          ? "border-b-2 border-ink bg-white/95"
          : "bg-transparent",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <SectionLink href="/#top" className="group flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-ink shadow-[2px_2px_0_0_var(--color-primary)] transition-transform group-hover:-rotate-6">
            <BrandMark fg="var(--color-primary)" bg="var(--color-ink)" className="h-7 w-7" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-ink">
            Photograph
          </span>
        </SectionLink>

        <div className="hidden items-center gap-1 xl:flex">
          <NavLinks className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-primary hover:text-ink" />
          <LocaleSwitcher />
          <Button href="#book" size="sm" className="ml-3 whitespace-nowrap">
            {t("cta")}
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? t("closeMenu") : t("openMenu")}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-white text-ink xl:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="overflow-hidden border-b-2 border-ink bg-white xl:hidden"
          >
            <div className="flex flex-col gap-1 px-5 pb-5 pt-2">
              <NavLinks
                onNavigate={() => setOpen(false)}
                className="rounded-xl px-4 py-3 font-semibold text-ink transition-colors hover:bg-primary"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <LocaleSwitcher />
                <Button
                  href="#book"
                  size="sm"
                  className="flex-none"
                  onClick={() => setOpen(false)}
                >
                  {t("cta")}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}