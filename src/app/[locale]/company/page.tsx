import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Mail, MapPin, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { BrandMark } from "@/components/ui/BrandMark";
import { LocaleSwitcher } from "@/components/ui/LocaleSwitcher";
import { Footer } from "@/components/sections/Footer";
import { contactEmail, contactPhones } from "@/data/contact";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "company.meta",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("company");
  const tFooter = await getTranslations("footer");

  const sections = [
    { id: "about", title: t("about.title"), text: t("about.text") },
    { id: "services", title: t("services.title"), text: t("services.text") },
    { id: "price", title: t("price.title"), text: t("price.text") },
    { id: "delivery", title: t("delivery.title"), text: t("delivery.text") },
    {
      id: "cancellation",
      title: t("cancellation.title"),
      text: t("cancellation.text"),
    },
    { id: "privacy", title: t("privacy.title"), text: t("privacy.text") },
    { id: "other", title: t("other.title"), text: t("other.text") },
    { id: "rules", title: t("rules.title"), text: t("rules.text") },
  ];

  return (
    <>
      <header className="border-b-2 border-ink bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-ink shadow-[2px_2px_0_0_var(--color-primary)]">
              <BrandMark
                fg="var(--color-primary)"
                bg="var(--color-ink)"
                className="h-7 w-7"
              />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              Photograph
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <LocaleSwitcher />
            <Link
              href="/"
              className="rounded-full border-2 border-ink px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-primary"
            >
              {t("back")}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <span className="inline-block -rotate-2 rounded-full border-2 border-ink bg-primary px-4 py-1 text-sm font-bold uppercase tracking-wider text-ink shadow-[2px_2px_0_0_var(--color-ink)]">
          {t("eyebrow")}
        </span>
        <h1 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-ink-muted">
          {t("intro")}
        </p>

        <section className="mt-10 rounded-2xl border-2 border-ink bg-primary-faint p-6 shadow-[4px_4px_0_0_var(--color-ink)]">
          <h2 className="font-display text-2xl font-bold">{t("contact.title")}</h2>
          <ul className="mt-5 grid gap-4 text-sm font-semibold sm:grid-cols-2">
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 flex-none" />
              <a href={`mailto:${contactEmail}`} className="break-all underline underline-offset-2">
                {contactEmail}
              </a>
            </li>
            {contactPhones.map((phone) => (
              <li key={phone.tel} className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 flex-none" />
                <a href={`tel:${phone.tel}`} className="underline underline-offset-2">
                  {phone.display}
                </a>
              </li>
            ))}
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 flex-none" />
              <span>{tFooter("location")}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 font-bold">{t("contact.website")}</span>
              <a
                href="https://www.photoevents.ge/"
                className="break-all underline underline-offset-2"
              >
                photoevents.ge
              </a>
            </li>
          </ul>
        </section>

        <div className="mt-12 space-y-10">
          {sections.map((section) => (
            <section key={section.id}>
              <h2 className="font-display text-2xl font-bold">{section.title}</h2>
              <p className="mt-3 leading-relaxed text-ink-soft">{section.text}</p>
            </section>
          ))}
        </div>
      </main>

      <Footer />
    </>
  );
}
