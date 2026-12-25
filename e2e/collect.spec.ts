import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { localDatabase } from "../scripts/local-staff.mjs";

test.use({ actionTimeout: 8000 });

type State = {
  packs: { id: string; type: string }[];
  cards: { id: string; slug: string; rarity: string; quantity: number }[];
  guest: boolean;
};
const stateOf = async (page: Page) => (await (await page.request.get("/api/me")).json()).player as State;
const total = (state: State) => state.cards.reduce((sum, card) => sum + card.quantity, 0);

/** Replaces a player's collection with copies of one card, in the ledger as well, so the balances stay true. */
async function giveOnly(player: string, card: string, quantity: number) {
  const db = localDatabase();
  await db.from("card_ledger").delete().eq("user_id", player).throwOnError();
  await db.from("user_cards").delete().eq("user_id", player).throwOnError();
  await db.from("user_cards").insert({ user_id: player, card_id: card, quantity }).throwOnError();
  await db
    .from("card_ledger")
    .insert({ user_id: player, card_id: card, delta: quantity, reason: "pack", operation_id: randomUUID() })
    .throwOnError();
}

async function looksRight(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

/** Reads the newest code that the local mailbox received for an address. */
async function emailedCode(address: string) {
  let code: string | undefined;
  await expect
    .poll(async () => {
      const list = await (
        await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`)
      ).json();
      if (!list.messages?.length) return false;
      const mail = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`)).json();
      code = /\b\d{6}\b/.exec(mail.Text)?.[0];
      return !!code;
    })
    .toBe(true);
  return code!;
}

test("a visitor collects, signs up, and finds the same cards on another device", async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.setTimeout(60_000);
  const email = `player-${info.project.name}-${Date.now().toString(36)}@worldful.test`;

  await test.step("the first pack needs no account", async () => {
    await page.goto("/");
    expect(await stateOf(page)).toBeNull();
    await page.getByRole("radio", { name: "Countries of the World" }).check();
    await page.getByRole("button", { name: /Open your starter pack/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Turn over your cards" })).toBeVisible();
    // The cards are safe before any is turned over.
    expect(total(await stateOf(page))).toBe(5);
    await looksRight(page);
    await dialog.getByRole("button", { name: "Turn over card 1" }).press("Enter");
    await expect(dialog.getByRole("link").first()).toBeFocused();
    await dialog.getByRole("button", { name: "Turn over all" }).click();
    await expect(dialog.getByRole("heading", { name: /Your new cards: \d/ })).toBeVisible();
    await looksRight(page);
  });

  await test.step("then the daily pack, once", async () => {
    await page.getByRole("button", { name: "Open your daily pack" }).last().click();
    await page.getByRole("button", { name: "Turn over all" }).click();
    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.getByText("You have opened today's packs")).toBeVisible();
    await page.reload();
    await expect(page.getByText("You have opened today's packs")).toBeVisible();
    await looksRight(page);
  });

  const before = await stateOf(page);
  expect(total(before)).toBe(8);

  await test.step("the album shows what is there and what is missing", async () => {
    await page.goto("/albums/countries-of-the-world");
    const owned = before.cards.length;
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", String(owned));
    await expect(page.getByRole("img", { name: /not collected yet/ })).toHaveCount(3 - owned);
    await looksRight(page);
  });

  await test.step("signing up keeps the collection", async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Collection" }).click();
    await looksRight(page);
    await page.getByRole("link", { name: "Keep your collection" }).click();
    await looksRight(page);
    const form = page.locator("form").first();
    await form.getByLabel("Email").fill(email);
    await form.getByLabel("I am 16 or older").check();
    await form.getByRole("button", { name: "Email me a code" }).click();
    await form.getByLabel("Six-digit code").fill("000000");
    await form.getByRole("button", { name: "Continue" }).click();
    await expect(form.getByText("That code is not right")).toBeVisible();
    await form.getByLabel("Six-digit code").fill(await emailedCode(email));
    await form.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
    const after = await stateOf(page);
    expect(after.guest).toBe(false);
    expect(after.cards).toEqual(before.cards);
  });

  await test.step("and it is there on another device", async () => {
    await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`, {
      method: "DELETE",
    });
    // Supabase allows one email per address per second.
    await page.waitForTimeout(1100);
    const other = await (await browser.newContext({ baseURL })).newPage();
    other.setDefaultTimeout(8000);
    await other.goto("/account");
    await other.getByLabel("Email").fill(email);
    await other.getByRole("button", { name: "Email me a code" }).click();
    await other.getByLabel("Six-digit code").waitFor();
    await other.getByLabel("Six-digit code").fill(await emailedCode(email));
    await other.getByRole("button", { name: "Continue" }).click();
    await expect(other.getByText(`Signed in as ${email}`)).toBeVisible();
    expect((await stateOf(other)).cards).toEqual(before.cards);
    await other.getByRole("button", { name: "Sign out" }).click();
    await expect(other.getByText("New here?")).toBeVisible();
    expect(await stateOf(other)).toBeNull();
  });
});

test("losing the connection while a pack opens loses nothing", async ({ page }) => {
  await page.goto("/albums/writing-systems");
  let cut = false;
  await page.route("**/albums/writing-systems", async (route) => {
    // Let the server open the pack, then lose its answer.
    if (route.request().method() === "POST" && route.request().postData()?.includes("writing-systems")) {
      await route.fetch();
      cut = true;
      await route.abort("connectionreset");
    } else await route.continue();
  });
  await page.getByRole("button", { name: /Open your starter pack/ }).click();
  await expect(page.getByRole("heading", { name: "Your pack is safe" })).toBeVisible();
  expect(cut).toBe(true);
  expect(total(await stateOf(page))).toBe(5);
  await page.unroute("**/albums/writing-systems");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Turn over card 5" })).toBeVisible();
  const after = await stateOf(page);
  expect(total(after)).toBe(5);
  expect(after.packs.map((pack) => pack.type)).toEqual(["daily"]);
});

test("a player swaps duplicates for a missing card", async ({ page }) => {
  await page.goto("/albums/countries-of-the-world");
  await page.getByRole("button", { name: /Open your starter pack/ }).click();
  await page.getByRole("button", { name: "Turn over all" }).click();
  // Make the outcome of the pack certain: four Japans, and Nigeria missing.
  const db = localDatabase();
  const token = (await page.context().cookies()).find((cookie) => cookie.name.endsWith("auth-token"))!.value;
  const session = JSON.parse(Buffer.from(token.replace(/^base64-/, ""), "base64url").toString());
  const { data: cards } = await db
    .from("cards")
    .select("id, entities!inner(slug)")
    .in("entities.slug", ["japan"])
    .throwOnError();
  await giveOnly(session.user.id, cards[0]!.id, 4);

  await page.goto("/cards/nigeria");
  await expect(page.getByRole("heading", { name: "Not in your collection yet" })).toBeVisible();
  await expect(page.getByText("Japan: 2").or(page.getByText("Japan: 3"))).toBeVisible();
  await looksRight(page);
  await page.getByRole("button", { name: "Swap for Nigeria" }).click();
  await expect(page.getByText("Nigeria is yours.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "In your collection" })).toBeVisible();
  await looksRight(page);
});

test.describe("requests at the same moment", () => {
  test.skip(({ isMobile }) => isMobile, "no screen involved");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  async function guest() {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await db.auth.signInAnonymously();
    const state = async () => (await db.rpc("my_state").throwOnError()).data as State;
    return { db, id: data.user!.id, state };
  }

  test("ten openings of one pack give one pack", async () => {
    const { db, state } = await guest();
    const states = await Promise.all(Array.from({ length: 10 }, state));
    expect(new Set(states.flatMap((s) => s.packs.map((p) => p.id))).size).toBe(2);
    const pack = states[0]!.packs.find((p) => p.type === "starter")!;
    const answers = await Promise.all(
      Array.from({ length: 10 }, () => db.rpc("open_pack", { grant_id: pack.id, album_slug: "landmarks" })),
    );
    expect(answers.map((a) => a.error)).toEqual(Array(10).fill(null));
    expect(new Set(answers.map((a) => JSON.stringify(a.data))).size).toBe(1);
    expect(total(await state())).toBe(5);
  });

  test("ten swaps cannot spend the same duplicates", async () => {
    const { db, id, state } = await guest();
    const admin = localDatabase();
    const { data } = await admin
      .from("cards")
      .select("id, rarity, entities!inner(slug)")
      .in("entities.slug", ["japan", "nintendo", "hangul"])
      .throwOnError();
    const find = (slug: string) =>
      data.find((card) => (card.entities as unknown as { slug: string }).slug === slug)!;
    const { data: rule } = await admin
      .from("rarity_rules")
      .select()
      .eq("rarity", find("nintendo").rarity)
      .single()
      .throwOnError();
    // Exactly enough for one swap.
    await giveOnly(id, find("japan").id, rule.swap_price + 1);
    const answers = await Promise.all(
      Array.from({ length: 10 }, () =>
        db.rpc("swap_cards", {
          operation_id: randomUUID(),
          wanted: find("nintendo").id,
          spend: { [find("japan").id]: rule.swap_price },
        }),
      ),
    );
    expect(answers.filter((a) => !a.error)).toHaveLength(1);
    expect((await state()).cards.map((card) => [card.slug, card.quantity]).sort()).toEqual([
      ["japan", 1],
      ["nintendo", 1],
    ]);
  });
});

test("personal data never enters a shared cache", async ({ request }) => {
  expect((await request.get("/api/me")).headers()["cache-control"]).toBe("private, no-store");
});
