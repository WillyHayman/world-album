import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { listWorlds } from "@/features/catalogue/queries";
import { ProgressView } from "@/features/player/progress-view";
import { pageLocale } from "@/lib/page-locale";
import { PRIVATE_PAGE } from "@/lib/page-metadata";

export const revalidate = 300;

type Props = PageProps<"/[locale]/progress">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "ProgressPage" });
  return { title: t("title"), ...PRIVATE_PAGE };
}

export default async function ProgressPage({ params }: Props) {
  const locale = pageLocale((await params).locale);
  const [t, worlds] = await Promise.all([getTranslations("ProgressPage"), listWorlds(locale)]);
  const albums = worlds.flatMap((world) => world.albums).map(({ slug, title }) => ({ slug, title }));
  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-10">
      <h1 className="mb-6 text-[clamp(38px,6vw,52px)]">{t("title")}</h1>
      <ProgressView albums={albums} />
    </div>
  );
}
