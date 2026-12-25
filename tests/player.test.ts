import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chooseSpend, countSpare } from "../features/player/choose-spend";
import { asTrouble, type OwnedCard, TROUBLES } from "../features/player/types";
import { nextQuestion } from "../features/player/next-question";
import { levelOf } from "../lib/level";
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

it("suggests a question that is still open, starting with cards already read", () => {
  const card = (slug: string, archived = false) => ({ slug, archived }) as OwnedCard;
  const cards = [card("gone", true), card("new"), card("read"), card("done")];
  const stages = { read: "explored", done: "mastered" } as const;
  expect(nextQuestion({ cards, stages })?.slug).toBe("read");
  expect(nextQuestion({ cards, stages }, "read")?.slug).toBe("new");
  expect(nextQuestion({ cards: [card("done"), card("gone", true)], stages })).toBeUndefined();
});

it("counts levels in hundreds", () => {
  expect(levelOf(0)).toEqual({ level: 1, goal: 100, share: 0 });
  expect(levelOf(99).level).toBe(1);
  expect(levelOf(100)).toEqual({ level: 2, goal: 200, share: 0 });
});

it("names every achievement that the database knows", () => {
  const sql = readFileSync("supabase/migrations/20261227090000_learn.sql", "utf8");
  const codes = [...sql.matchAll(/^ {2}\(\d+, '(\w+)'/gm)].map((match) => match[1]);
  expect(codes).toHaveLength(13);
  expect(Object.keys(messages.Achievement).sort()).toEqual(codes.sort());
});
