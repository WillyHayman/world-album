"use client";

import { useTranslations } from "next-intl";
import { AlbumProgress } from "@/components/album-progress";
import { Art } from "@/components/art";
import { CardSlot, CollectibleCard } from "@/components/collectible-card";
import { Link } from "@/i18n/navigation";
import type { Rarity } from "@/lib/rarity";
import { usePlayer } from "./player-provider";

type AlbumCard = {
  id: string;
  number: number;
  slug: string;
  name: string;
  kind: string;
  rarity: Rarity | null;
  image: string;
  tint?: string;
};

/** Visitors see every card. Players see theirs, with a numbered slot for each missing one. */
export function AlbumCards({ album, cards }: { album: string; cards: AlbumCard[] }) {
  const { state } = usePlayer();
  const t = useTranslations();
  const mine = new Map(state?.cards.map((card) => [card.id, card.quantity]));
  const collected = cards.filter((card) => mine.has(card.id)).length;

  return (
    <>
      {state && (
        <div className="mb-6 max-w-md">
          <AlbumProgress collected={collected} total={cards.length} />
          {state.completed.includes(album) && <p className="mt-2 font-semibold">{t("Album.finished")}</p>}
        </div>
      )}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {cards.map((card) => {
          const quantity = mine.get(card.id) ?? 0;
          return (
            <li key={card.id}>
              <Link
                href={`/cards/${card.slug}`}
                className="rounded-card block transition-transform hover:-translate-y-1"
              >
                {state && !quantity ? (
                  <CardSlot number={card.number} name={card.name} />
                ) : (
                  <CollectibleCard
                    number={card.number}
                    name={card.name}
                    kind={card.kind}
                    rarity={card.rarity}
                    tint={card.tint}
                    art={<Art src={card.image} />}
                    badge={quantity > 1 ? t("Card.copies", { count: quantity }) : undefined}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
