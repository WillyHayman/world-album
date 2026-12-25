import "@fontsource-variable/figtree";
import "@fontsource-variable/gabarito";
import "../globals.css";
import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { directionOf } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { BRAND } from "@/lib/brand";

export const dynamicParams = false;
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s | ${BRAND.name}` },
  // Nothing is public yet. Remove when Slice 1 ships.
  robots: { index: false },
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Common");

  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
          {t("skip")}
        </a>
        <header className="bg-deep text-white">
          <p className="font-title mx-auto flex min-h-15 max-w-[1160px] items-center px-4 text-xl font-extrabold">
            {BRAND.name}
          </p>
        </header>
        <main id="main" className="flex flex-1 flex-col">
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </main>
      </body>
    </html>
  );
}
