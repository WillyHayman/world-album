import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Art } from "@/components/art";
import { CollectibleCard } from "@/components/collectible-card";
import { getAlbum } from "@/features/catalogue/queries";
import { Link } from "@/i18n/navigation";
import { ACCENTS, tintOf } from "@/lib/accents";
import { pageLocale } from "@/lib/page-locale";

export const revalidate = 300;
// Pages are made on first visit and then kept, so new albums need no rebuild.
export const generateStaticParams = () => [];

type Props = PageProps<"/[locale]/albums/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const album = await getAlbum(slug, pageLocale(locale));
  return album ? { title: album.title, description: album.description } : {};
}

export default async function AlbumPage({ params }: Props) {
  const { locale: requested, slug } = await params;
  const locale = pageLocale(requested);
  const album = await getAlbum(slug, locale);
  if (!album) notFound();
  const [t, kinds] = await Promise.all([getTranslations("Album"), getTranslations("Kind")]);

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
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {album.cards.map((card) => (
              <li key={card.slug}>
                <Link
                  href={`/cards/${card.slug}`}
                  className="rounded-card block transition-transform hover:-translate-y-1"
                >
                  <CollectibleCard
                    number={card.number}
                    name={card.name}
                    kind={kinds(card.kind)}
                    rarity={card.rarity}
                    tint={tintOf(card.number)}
                    art={<Art src={card.image} />}
                  />
                </Link>
              </li>
            ))}
          </ul>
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
