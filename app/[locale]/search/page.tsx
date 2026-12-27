import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Art } from "@/components/art";
import { SearchForm } from "@/components/search-form";
import { searchCatalogue } from "@/features/catalogue/queries";
import { Link } from "@/i18n/navigation";
import { tintFor } from "@/lib/accents";
import { pageLocale } from "@/lib/page-locale";
import { PRIVATE_PAGE } from "@/lib/page-metadata";

// Every search is different, so this page is never stored.
export const dynamic = "force-dynamic";

type Props = PageProps<"/[locale]/search">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: pageLocale((await params).locale), namespace: "Search" });
  return { title: t("title"), ...PRIVATE_PAGE };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const locale = pageLocale((await params).locale);
  const { q } = await searchParams;
  const term = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 60) ?? "";
  const [t, kinds, results] = await Promise.all([
    getTranslations("Search"),
    getTranslations("Kind"),
    searchCatalogue(term, locale),
  ]);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-10">
      <h1 className="mb-5 text-[clamp(38px,6vw,52px)]">{t("title")}</h1>
      <SearchForm term={term} />
      {term.length === 1 && <p className="mt-8 text-lg">{t("short")}</p>}
      {term.length > 1 && results.length === 0 && (
        <div className="mt-8">
          <h2 className="text-2xl">{t("none", { term })}</h2>
          <p className="mt-2">
            <Link href="/albums" className="text-link inline-flex min-h-11 items-center underline">
              {t("hint")}
            </Link>
          </p>
        </div>
      )}
      {results.length > 0 && (
        <>
          <h2 className="mt-8 text-2xl">{t("found", { term, count: results.length })}</h2>
          <ul className="border-line mt-4 border-b">
            {results.map((result) => (
              <li key={`${result.type}-${result.slug}`} className="border-line border-t">
                <Link
                  href={result.type === "album" ? `/albums/${result.slug}` : `/cards/${result.slug}`}
                  className="group flex items-center gap-4 py-3"
                >
                  <span
                    className={`rounded-art block size-16 shrink-0 overflow-hidden ${tintFor(result.slug)}`}
                  >
                    {result.image && <Art src={result.image} />}
                  </span>
                  <span>
                    <span className="font-title text-xl font-extrabold group-hover:underline">
                      {result.name}
                    </span>
                    <span className="text-soft block text-sm">
                      {result.kind ? kinds(result.kind) : t("album")}
                    </span>
                    <span className="block">{result.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
