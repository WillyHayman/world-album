import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AlbumProgress } from "@/components/album-progress";
import { Button } from "@/components/button";
import { CardSlot, CollectibleCard } from "@/components/collectible-card";
import { routing } from "@/i18n/routing";
import { tintOf } from "@/lib/accents";
import { PRIVATE_PAGE } from "@/lib/page-metadata";
import { RARITIES } from "@/lib/rarity";

const SWATCHES = {
  sea: "bg-sea",
  deep: "bg-deep",
  red: "bg-red",
  ink: "bg-ink",
  panel: "bg-panel",
  butter: "bg-butter",
  rose: "bg-rose",
  mint: "bg-mint",
  sky: "bg-sky",
  apricot: "bg-apricot",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 text-[32px]">{title}</h2>
      {children}
    </section>
  );
}

export const metadata = PRIVATE_PAGE;

export default async function StyleguidePage({ params }: PageProps<"/[locale]/styleguide">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Styleguide");

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-10">
      <h1 className="text-[clamp(38px,6vw,52px)]">{t("title")}</h1>
      <p className="text-soft mt-2">{t("intro")}</p>

      <Section title={t("colours")}>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {Object.entries(SWATCHES).map(([name, swatch]) => (
            <li key={name} className="text-sm">
              <span className={`rounded-card border-line mb-1 block h-16 border ${swatch}`} />
              {name}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("type")}>
        <p className="font-title text-xl font-extrabold">{t("sample")}</p>
        <p className="mt-2 max-w-[65ch]">{t("body")}</p>
      </Section>

      <Section title={t("buttons")}>
        <div className="flex flex-wrap gap-3">
          <Button>{t("primary")}</Button>
          <Button look="secondary">{t("secondary")}</Button>
          <Button disabled>{t("disabled")}</Button>
        </div>
      </Section>

      <Section title={t("cards")}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
          {RARITIES.map((rarity, i) => (
            <CollectibleCard
              key={rarity}
              number={i + 1}
              tint={tintOf(i + 1)}
              name={t("example")}
              kind={t("kind")}
              rarity={rarity}
            />
          ))}
          <CardSlot number={6} name={t("example")} />
        </div>
      </Section>

      <Section title={t("progress")}>
        <div className="max-w-sm">
          <AlbumProgress collected={34} total={50} />
        </div>
      </Section>
    </div>
  );
}
