import { getTranslations } from "next-intl/server";
import { AlbumGrid } from "@/components/album-tile";
import { getPackOdds, listWorlds } from "@/features/catalogue/queries";
import { PackDesk } from "@/features/player/pack-desk";
import { Link } from "@/i18n/navigation";
import { pageLocale } from "@/lib/page-locale";

export const revalidate = 300;

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const locale = pageLocale((await params).locale);
  const [t, worlds, odds] = await Promise.all([getTranslations("Home"), listWorlds(locale), getPackOdds()]);
  const openable = worlds.flatMap((world) => world.albums).filter((album) => odds[album.slug]);

  return (
    <>
      <section className="bg-sea text-white">
        <div className="mx-auto w-full max-w-[1160px] px-4 py-14">
          <h1 className="text-[clamp(38px,6vw,52px)]">{t("title")}</h1>
          <p className="mt-4 mb-7 max-w-[44ch] text-lg">{worlds.length ? t("intro") : t("soon")}</p>
          {openable.length > 0 && (
            <PackDesk albums={openable.map(({ slug, title }) => ({ slug, title }))} odds={odds} />
          )}
        </div>
      </section>
      {worlds.length > 0 && (
        <div className="mx-auto w-full max-w-[1160px] px-4 pb-14">
          {worlds.map((world) => (
            <section key={world.slug} className="mt-12">
              <h2 className="text-[32px]">{world.name}</h2>
              <p className="text-soft mt-1 mb-5">{world.description}</p>
              <AlbumGrid albums={world.albums} />
            </section>
          ))}
          <p className="mt-10">
            <Link
              href="/albums"
              className="text-link inline-flex min-h-11 items-center font-semibold underline"
            >
              {t("browse")}
            </Link>
          </p>
        </div>
      )}
    </>
  );
}
