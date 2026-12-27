import "@fontsource-variable/figtree";
import "@fontsource-variable/gabarito";
import "../globals.css";
import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { directionOf } from "@/i18n/locales";
import { PlayerProvider } from "@/features/player/player-provider";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { BRAND } from "@/lib/brand";
import en from "@/messages/en.json";
import { IS_INDEXED, SITE_URL } from "@/lib/site";
import { CountView } from "@/features/stats/count-view";

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s | ${BRAND.name}` },
  metadataBase: SITE_URL,
  robots: { index: IS_INDEXED },
  description: en.Home.intro,
  openGraph: { siteName: BRAND.name, type: "website", images: "/share.png" },
  twitter: { card: "summary_large_image" },
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Common");

  const links = [
    ["/albums", "albums"],
    ["/collection", "collection"],
    ["/search", "search"],
    ["/account", "account"],
  ] as const;

  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <CountView />
          <PlayerProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
              {t("skip")}
            </a>
            <header className="bg-deep text-white">
              <div className="mx-auto flex min-h-15 max-w-[1160px] items-center gap-2 px-4">
                <Link
                  href="/"
                  className="font-title me-auto flex min-h-11 items-center text-xl font-extrabold"
                >
                  {BRAND.name}
                </Link>
                <nav aria-label={t("menu")} className="hidden font-semibold md:flex">
                  {links.map(([href, name]) => (
                    <Link key={href} href={href} className="flex min-h-11 items-center px-3 hover:underline">
                      {t(name)}
                    </Link>
                  ))}
                </nav>
              </div>
            </header>
            <main id="main" className="flex flex-1 flex-col">
              {children}
            </main>
            <footer className="border-line text-soft border-t">
              <nav
                aria-label={t("more")}
                className="mx-auto -my-px flex max-w-[1160px] flex-wrap gap-x-5 px-4 py-2 text-sm"
              >
                {(["about", "privacy", "terms"] as const).map((name) => (
                  <Link key={name} href={`/${name}`} className="flex min-h-11 items-center underline">
                    {t(name)}
                  </Link>
                ))}
              </nav>
            </footer>
            {/* On phones the menu sits within reach of a thumb. */}
            <nav
              aria-label={t("menu")}
              className="bg-deep sticky bottom-0 z-2 flex text-sm font-semibold text-white md:hidden"
            >
              {links.map(([href, name]) => (
                <Link key={href} href={href} className="flex min-h-13 flex-1 items-center justify-center">
                  {t(name)}
                </Link>
              ))}
            </nav>
          </PlayerProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
