import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { localDatabase } from "../scripts/local-staff.mjs";

export type State = {
  packs: { id: string; type: string }[];
  cards: { id: string; slug: string; rarity: string; quantity: number }[];
  guest: boolean;
  xp: number;
  learningAnswers: number;
  stages: Record<string, string>;
};
export const stateOf = async (page: Page) =>
  (await (await page.request.get("/api/me")).json()).player as State;
export const total = (state: State) => state.cards.reduce((sum, card) => sum + card.quantity, 0);

/** Replaces a player's collection with copies of some cards, in the ledger as well, so the balances stay true. */
export async function giveOnly(player: string, cards: string[], quantity: number) {
  const db = localDatabase();
  await db.from("card_ledger").delete().eq("user_id", player).throwOnError();
  await db.from("user_cards").delete().eq("user_id", player).throwOnError();
  const rows = cards.map((card_id) => ({ user_id: player, card_id }));
  await db
    .from("user_cards")
    .insert(rows.map((row) => ({ ...row, quantity })))
    .throwOnError();
  await db
    .from("card_ledger")
    .insert(rows.map((row) => ({ ...row, delta: quantity, reason: "pack", operation_id: randomUUID() })))
    .throwOnError();
}

/** Who the session cookie of a page belongs to. */
export async function playerId(page: Page): Promise<string> {
  const token = (await page.context().cookies()).find((cookie) => cookie.name.endsWith("auth-token"))!.value;
  return JSON.parse(Buffer.from(token.replace(/^base64-/, ""), "base64url").toString()).user.id;
}

export async function looksRight(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
