import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProsePage } from "@/components/prose-page";
import { about } from "@/content/pages/about";

import { pageLocale } from "@/lib/page-locale";
import { publicPage } from "@/lib/page-metadata";

type Props = PageProps<"/[locale]/about">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Common" });
  return { title: t("about"), ...publicPage("/about", locale) };
}

// In English only for now. A legal text needs its own checked translation, not an automatic one.
export default async function AboutPage({ params }: Props) {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "Common" });
  return <ProsePage title={t("about")} sections={about} />;
}
