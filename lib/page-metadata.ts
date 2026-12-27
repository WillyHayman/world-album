import type { Metadata } from "next";
import type { Locale } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";
import { IS_INDEXED } from "./site";

/** For pages that search engines may show. `ready: false` keeps one of them out. */
export const publicPage = (href: string, locale: Locale, ready = true): Metadata => ({
  alternates: { canonical: getPathname({ href, locale }) },
  robots: { index: IS_INDEXED && ready },
});

/** For pages that are different for everyone, or mean nothing to somebody who comes from a search. */
export const PRIVATE_PAGE: Metadata = { robots: { index: false } };
