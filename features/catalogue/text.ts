import { DEFAULT_LOCALE, PSEUDO_LOCALE } from "../../i18n/locales";

/** Which language card content is read in. The mirrored test language has no content of its own. */
export const contentLocale = (locale: string) => (locale === PSEUDO_LOCALE ? DEFAULT_LOCALE : locale);

/** The wanted language, or English when a translation is missing. */
export function pick<T extends { locale: string }>(rows: T[], locale: string): T | undefined {
  return (
    rows.find((row) => row.locale === contentLocale(locale)) ??
    rows.find((row) => row.locale === DEFAULT_LOCALE)
  );
}

/** Formats '2026', '2026-07' or '2026-07-01' without inventing precision. */
export function formatPartialDate(value: string, locale: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(contentLocale(locale), {
    year: "numeric",
    month: month ? "long" : undefined,
    day: day ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
}

export const isSlug = (value: string) => value.length <= 80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
