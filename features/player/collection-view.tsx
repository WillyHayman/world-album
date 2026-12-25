"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Art } from "@/components/art";
import { Button } from "@/components/button";
import { CollectibleCard } from "@/components/collectible-card";
import { Link } from "@/i18n/navigation";
import { RARITIES } from "@/lib/rarity";
import { countSpare } from "./choose-spend";
import { usePlayer } from "./player-provider";
import { LevelBar } from "./level-bar";
import { SaveReminder } from "./save-reminder";

type Filter = "all" | "duplicates" | (typeof RARITIES)[number];

export function CollectionView() {
  const { status, state, refresh } = usePlayer();
  const t = useTranslations();
  const [filter, setFilter] = useState<Filter>("all");

  if (status === "loading")
    return (
      <div aria-hidden className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="bg-panel rounded-card aspect-5/7" />
        ))}
      </div>
    );
  if (status === "broken")
    return (
      <div className="grid justify-items-start gap-4">
        <p role="alert">{t("Trouble.offline")}</p>
        <Button onClick={() => void refresh()}>{t("Pack.retry")}</Button>
      </div>
    );
  if (!state?.cards.length)
    return (
      <div className="grid justify-items-start gap-4">
        <p className="text-lg">{t("Collection.empty")}</p>
        <Link
          href="/"
          className="bg-red hover:bg-red-dark flex min-h-11 items-center rounded-[10px] px-5 font-semibold text-white"
        >
          {t("Collection.open")}
        </Link>
      </div>
    );

  const duplicates = state.cards.filter((card) => card.quantity > 1);
  const shown =
    filter === "all"
      ? state.cards
      : filter === "duplicates"
        ? duplicates
        : state.cards.filter((card) => card.rarity === filter);
  const filters: [Filter, string][] = [
    ["all", t("Collection.all", { count: state.cards.length })],
    ["duplicates", t("Collection.duplicates", { count: duplicates.length })],
    ...RARITIES.filter((r) => state.cards.some((card) => card.rarity === r)).map((r): [Filter, string] => [
      r,
      t(`Rarity.${r}`),
    ]),
  ];

  return (
    <>
      <SaveReminder />
      <LevelBar />
      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className="border-line hover:bg-panel aria-pressed:bg-sea aria-pressed:border-sea min-h-11 rounded-full border-2 px-4 font-semibold aria-pressed:text-white"
          >
            {label}
          </button>
        ))}
      </div>
      {filter === "duplicates" && duplicates.length > 0 && (
        <p className="mb-6 max-w-[60ch]">{t("Collection.spare", { count: countSpare(state.cards) })}</p>
      )}
      {shown.length === 0 && <p>{t("Collection.emptyFilter")}</p>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {shown.map((card) => {
          const face = (
            <CollectibleCard
              name={card.name}
              kind={t(`Kind.${card.kind}`)}
              rarity={card.rarity}
              art={<Art src={card.image} />}
              badge={card.quantity > 1 ? t("Card.copies", { count: card.quantity }) : undefined}
            />
          );
          return (
            <li key={card.id}>
              {card.archived ? (
                <>
                  {face}
                  <p className="text-soft mt-1 text-sm">{t("Collection.archived")}</p>
                </>
              ) : (
                <Link
                  href={`/cards/${card.slug}`}
                  className="rounded-card block transition-transform hover:-translate-y-1"
                >
                  {face}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
