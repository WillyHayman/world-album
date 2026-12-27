import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProsePage } from "@/components/prose-page";
import { terms } from "@/content/pages/terms";
import { DRAFT_NOTICE } from "@/content/pages/operator";
import { pageLocale } from "@/lib/page-locale";
import { publicPage } from "@/lib/page-metadata";

type Props = PageProps<"/[locale]/terms">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Common" });
  return { title: t("terms"), ...publicPage("/terms", locale) };
}

// In English only for now. A legal text needs its own checked translation, not an automatic one.
export default async function TermsPage({ params }: Props) {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "Common" });
  return <ProsePage title={t("terms")} notice={DRAFT_NOTICE} sections={terms} />;
}
