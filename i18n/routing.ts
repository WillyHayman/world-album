import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, enabledLocales } from "./locales";

export const routing = defineRouting({
  locales: enabledLocales(process.env.ENABLE_PSEUDO_LOCALE === "true"),
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  // Addresses decide the language, so shared links and caches behave the same for everyone.
  localeDetection: false,
  localeCookie: false,
});
