import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { getAlbum, getPackOdds } from "@/features/catalogue/queries";
import { AlbumCards } from "@/features/player/album-cards";
import { PackDesk } from "@/features/player/pack-desk";
import { Link } from "@/i18n/navigation";
import { ACCENTS, tintOf } from "@/lib/accents";
import { pageLocale } from "@/lib/page-locale";
import { publicPage } from "@/lib/page-metadata";

export const revalidate = 300;
// Pages are made on first visit and then kept, so new albums need no rebuild.
export const generateStaticParams = () => [];

type Props = PageProps<"/[locale]/albums/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const album = await getAlbum(slug, pageLocale(locale));
  if (!album) return {};
  return {
    title: album.title,
    description: album.description,
    ...publicPage(`/albums/${slug}`, pageLocale(locale)),
  };
}

export default async function AlbumPage({ params }: Props) {
  const { locale: requested, slug } = await params;
  const locale = pageLocale(requested);
  const album = await getAlbum(slug, locale);
  if (!album) notFound();
  const [t, kinds, odds] = await Promise.all([
    getTranslations("Album"),
    getTranslations("Kind"),
    getPackOdds(),
  ]);

  return (
    <>
      <div className={`text-night ${ACCENTS[album.accent]}`}>
        <div className="mx-auto w-full max-w-[1160px] px-4 py-10">
          <p className="font-semibold">{album.world}</p>
          <h1 className="mt-1 text-[clamp(38px,6vw,52px)]">{album.title}</h1>
          <p className="mt-2 max-w-[50ch] text-lg">{album.description}</p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[1160px] px-4 py-10">
        {album.cards.length ? (
          <>
            {odds[slug] && (
              <div className="bg-sea rounded-card mb-8 p-5 text-white">
                <PackDesk albums={[{ slug, title: album.title }]} odds={odds} />
              </div>
            )}
            <AlbumCards
              album={slug}
              cards={album.cards.map((card) => ({
                ...card,
                kind: kinds(card.kind),
                tint: tintOf(card.number),
              }))}
            />
          </>
        ) : (
          <p className="text-lg">{t("empty")}</p>
        )}
        <p className="mt-10">
          <Link
            href="/albums"
            className="text-link inline-flex min-h-11 items-center font-semibold underline"
          >
            {t("others")}
          </Link>
        </p>
      </div>
    </>
  );
}
