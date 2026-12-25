import { RARITIES, type Rarity } from "../../lib/rarity";
import type { OwnedCard } from "./types";

type Stack = Pick<OwnedCard, "id" | "name" | "rarity" | "quantity">;

/**
 * Picks which duplicates to give up: the most common first, and within a rarity from the tallest stack.
 * Returns null if there are not enough. One copy of everything always stays.
 */
export function chooseSpend(
  cards: Stack[],
  price: number,
): { id: string; name: string; count: number }[] | null {
  const rank = (rarity: Rarity) => RARITIES.indexOf(rarity);
  const stacks = cards.filter((card) => card.quantity > 1).map((card) => ({ ...card, count: 0 }));
  for (let paid = 0; paid < price; paid++) {
    const left = (stack: (typeof stacks)[number]) => stack.quantity - 1 - stack.count;
    const next = stacks
      .filter((stack) => left(stack) > 0)
      .sort(
        (a, b) => rank(a.rarity) - rank(b.rarity) || left(b) - left(a) || a.name.localeCompare(b.name),
      )[0];
    if (!next) return null;
    next.count++;
  }
  return stacks.filter((stack) => stack.count).map(({ id, name, count }) => ({ id, name, count }));
}

export const countSpare = (cards: Pick<OwnedCard, "quantity">[]) =>
  cards.reduce((sum, card) => sum + card.quantity - 1, 0);
