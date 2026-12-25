import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import en from "@/messages/en.json";
import { PSEUDO_LOCALE } from "./locales";
import { pseudoMessages } from "./pseudo";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return { locale, messages: locale === PSEUDO_LOCALE ? pseudoMessages(en) : en };
});
