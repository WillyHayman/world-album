import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AlbumGrid } from "@/components/album-tile";
import { listWorlds } from "@/features/catalogue/queries";
import { pageLocale } from "@/lib/page-locale";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/albums">): Promise<Metadata> {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "Albums" });
  return { title: t("title"), description: t("intro") };
}

export default async function AlbumsPage({ params }: PageProps<"/[locale]/albums">) {
  const locale = pageLocale((await params).locale);
  const [t, worlds] = await Promise.all([getTranslations("Albums"), listWorlds(locale)]);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-10">
      <h1 className="text-[clamp(38px,6vw,52px)]">{t("title")}</h1>
      <p className="text-soft mt-2 text-lg">{t("intro")}</p>
      <nav aria-label={t("title")} className="mt-5 flex flex-wrap gap-2">
        {worlds.map((world) => (
          <a
            key={world.slug}
            href={`#${world.slug}`}
            className="border-line hover:bg-panel flex min-h-11 items-center rounded-full border-2 px-4 font-semibold"
          >
            {world.name}
          </a>
        ))}
      </nav>
      {worlds.map((world) => (
        <section key={world.slug} id={world.slug} className="mt-12 scroll-mt-4">
          <h2 className="text-[32px]">{world.name}</h2>
          <p className="text-soft mt-1 mb-5">{world.description}</p>
          <AlbumGrid albums={world.albums} />
        </section>
      ))}
    </div>
  );
}
