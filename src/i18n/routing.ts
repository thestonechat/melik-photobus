import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ka"],
  defaultLocale: "ka",
  localePrefix: "always",
  // Everyone lands on Georgian; English is one click away in the switcher.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];