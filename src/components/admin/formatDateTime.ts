import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import { ka } from "date-fns/locale/ka";

// Servers run in UTC; the business and its admins are in Georgia.
const TBILISI = tz("Asia/Tbilisi");

export function formatDateTime(iso: string, locale: string) {
  return format(iso, "d MMM yyyy, HH:mm", {
    locale: locale === "ka" ? ka : enUS,
    in: TBILISI,
  });
}
