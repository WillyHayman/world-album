import "@fontsource-variable/figtree";
import "@fontsource-variable/gabarito";
import "../globals.css";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { BRAND } from "@/lib/brand";

// The editors' tool is in English only, so its text is written in place instead of in messages/.
export const metadata: Metadata = {
  title: { default: `${BRAND.name} editors`, template: `%s | ${BRAND.name} editors` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
