import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountView } from "@/features/player/account-view";
import { pageLocale } from "@/lib/page-locale";
import { PRIVATE_PAGE } from "@/lib/page-metadata";

type Props = PageProps<"/[locale]/account">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "Account" });
  return { title: t("title"), ...PRIVATE_PAGE };
}

export default async function AccountPage({ params }: Props) {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "Account" });
  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-10">
      <h1 className="mb-6 text-[clamp(38px,6vw,52px)]">{t("title")}</h1>
      <AccountView />
    </div>
  );
}
