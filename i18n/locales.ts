export const DEFAULT_LOCALE = "en";

/** Mirrored, accented English. It proves right-to-left layouts before Hebrew exists. */
export const PSEUDO_LOCALE = "ar-XB";

export type Locale = typeof DEFAULT_LOCALE | typeof PSEUDO_LOCALE;

export const enabledLocales = (pseudo: boolean): Locale[] =>
  pseudo ? [DEFAULT_LOCALE, PSEUDO_LOCALE] : [DEFAULT_LOCALE];

const RTL_LANGUAGES = new Set(["ar", "he", "fa", "ur"]);
export const directionOf = (locale: string) =>
  RTL_LANGUAGES.has(locale.split("-")[0] ?? "") ? "rtl" : "ltr";
