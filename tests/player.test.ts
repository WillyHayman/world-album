import { describe, expect, it } from "vitest";
import { chooseSpend, countSpare } from "../features/player/choose-spend";
import { asTrouble, TROUBLES } from "../features/player/types";
import messages from "../messages/en.json";

const stack = (id: string, rarity: "common" | "rare" | "legendary", quantity: number) => ({
  id,
  name: id,
  rarity,
  quantity,
});

describe("choosing duplicates to swap", () => {
  it("gives up the most common first, from the tallest stack, and keeps one of each", () => {
    const cards = [
      stack("a", "common", 2),
      stack("b", "common", 4),
      stack("c", "rare", 5),
      stack("d", "legendary", 2),
    ];
    expect(chooseSpend(cards, 3)).toEqual([
      { id: "a", name: "a", count: 1 },
      { id: "b", name: "b", count: 2 },
    ]);
    expect(chooseSpend(cards, 6)?.find((s) => s.id === "c")?.count).toBe(2);
    expect(countSpare(cards)).toBe(9);
    expect(chooseSpend(cards, 9)?.map((s) => s.count)).toEqual([1, 3, 4, 1]);
  });
  it("refuses when there are not enough", () => {
    expect(chooseSpend([stack("a", "common", 3)], 3)).toBeNull();
    expect(chooseSpend([], 1)).toBeNull();
  });
});

it("has a sentence for every problem", () => {
  expect(Object.keys(messages.Trouble).sort()).toEqual([...TROUBLES].sort());
  expect(asTrouble("something new")).toBe("failed");
});
