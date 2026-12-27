import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProsePage } from "@/components/prose-page";
import { privacy } from "@/content/pages/privacy";
import { DRAFT_NOTICE } from "@/content/pages/operator";
import { pageLocale } from "@/lib/page-locale";
import { publicPage } from "@/lib/page-metadata";

type Props = PageProps<"/[locale]/privacy">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Common" });
  return { title: t("privacy"), ...publicPage("/privacy", locale) };
}

// In English only for now. A legal text needs its own checked translation, not an automatic one.
export default async function PrivacyPage({ params }: Props) {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "Common" });
  return <ProsePage title={t("privacy")} notice={DRAFT_NOTICE} sections={privacy} />;
}
