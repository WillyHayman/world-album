import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Art } from "@/components/art";
import { CollectibleCard } from "@/components/collectible-card";
import { getCard, getSwapPrices } from "@/features/catalogue/queries";
import { formatPartialDate } from "@/features/catalogue/text";
import { CardStatus } from "@/features/player/card-status";
import { ReportMistake } from "@/features/player/report-mistake";
import { Learn } from "@/features/player/learn";
import { Link } from "@/i18n/navigation";
import { tintOf } from "@/lib/accents";
import { pageLocale } from "@/lib/page-locale";
import { publicPage } from "@/lib/page-metadata";

export const revalidate = 300;
export const generateStaticParams = () => [];

type Props = PageProps<"/[locale]/cards/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const card = await getCard(slug, pageLocale(locale));
  if (!card) return {};
  return {
    title: card.name,
    description: card.intro,
    ...publicPage(`/cards/${slug}`, pageLocale(locale), !card.isPreview),
  };
}

export default async function CardPage({ params }: Props) {
  const { locale: requested, slug } = await params;
  const locale = pageLocale(requested);
  const card = await getCard(slug, locale);
  if (!card) notFound();
  const [t, kinds, prices] = await Promise.all([
    getTranslations("CardPage"),
    getTranslations("Kind"),
    getSwapPrices(),
  ]);
  const number = card.albums[0]?.number;

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-8">
      {card.isPreview && (
        <p className="bg-focus text-night rounded-card mb-6 px-4 py-3 font-semibold">{t("preview")}</p>
      )}
      <article className="grid gap-8 md:grid-cols-[300px_minmax(0,1fr)] md:gap-12">
        <div className="mx-auto w-full max-w-[260px] md:max-w-none">
          <CollectibleCard
            number={number}
            name={card.name}
            kind={kinds(card.kind)}
            rarity={card.rarity}
            tint={number ? tintOf(number) : undefined}
            art={<Art src={card.image.path} eager />}
          />
          <p className="text-soft mt-3 text-sm">{t("credit", { credit: card.image.credit })}</p>
        </div>
        <div>
          <h1 className="text-[clamp(38px,6vw,52px)]">{card.name}</h1>
          <p className="mt-3 max-w-[50ch] text-xl">{card.intro}</p>
          {card.albums.map((album) => (
            <p key={album.slug} className="mt-3">
              {t("inAlbum", { number: album.number })}{" "}
              <Link href={`/albums/${album.slug}`} className="text-link font-semibold underline">
                {album.title}
              </Link>
            </p>
          ))}

          <CardStatus
            key={slug}
            id={card.id}
            slug={slug}
            name={card.name}
            album={card.albums[0]?.slug}
            price={card.inPacks && card.rarity && prices ? prices[card.rarity] : null}
          />

          <h2 className="mt-9 text-2xl">{t("facts")}</h2>
          <ul className="border-line mt-3 border-b">
            {card.facts.map((fact) => (
              <li key={fact.text} className="border-line border-t py-4">
                <p className="max-w-[60ch] text-lg">{fact.text}</p>
                <p className="text-soft mt-1 text-sm">
                  {fact.asOf && <>{t("asOf", { date: formatPartialDate(fact.asOf, locale) })}. </>}
                  {t("sources")}{" "}
                  {fact.sources.map((source, i) => (
                    <span key={source.url}>
                      {i > 0 && ", "}
                      <a href={source.url} rel="noopener" className="text-link underline">
                        <bdi>{source.publisher}</bdi>
                      </a>
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
          {card.question && <Learn key={slug} id={card.id} slug={slug} question={card.question} />}
          {card.checkedAt && !card.isPreview && (
            <p className="text-soft mt-3 text-sm">
              {t("checked", { date: formatPartialDate(card.checkedAt, locale) })}
            </p>
          )}
          <ReportMistake key={slug} slug={slug} />
        </div>
      </article>

      {card.connections.length > 0 && (
        <section className="mt-12">
          <h2 className="text-[32px]">{t("connections")}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-5">
            {card.connections.map((link) => (
              <li key={link.slug}>
                <Link
                  href={`/cards/${link.slug}`}
                  className="rounded-card block transition-transform hover:-translate-y-1"
                >
                  <CollectibleCard
                    name={link.name}
                    kind={kinds(link.kind)}
                    rarity={link.rarity}
                    art={<Art src={link.image} />}
                  />
                  <span className="mt-2 block">{link.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
