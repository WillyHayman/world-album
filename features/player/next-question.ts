import type { PlayerState } from "./types";

/** A card the player owns and has not mastered. Ones they have already read come first. */
export function nextQuestion({ cards, stages }: Pick<PlayerState, "cards" | "stages">, except?: string) {
  const open = cards.filter(
    (card) => !card.archived && card.slug !== except && stages[card.slug] !== "mastered",
  );
  return open.find((card) => stages[card.slug] === "explored") ?? open[0];
}
