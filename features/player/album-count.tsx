"use client";

import { useTranslations } from "next-intl";
import { usePlayer } from "./player-provider";

/** "3 of 50 collected" for a player, "Cards: 50" for a visitor. */
export function AlbumCount({ slug, total }: { slug: string; total: number }) {
  const { state } = usePlayer();
  const t = useTranslations();
  if (!state) return t("Albums.count", { count: total });
  const collected = state.cards.filter((card) => !card.archived && card.albums.includes(slug)).length;
  return t("Progress.label", { collected, total });
}
