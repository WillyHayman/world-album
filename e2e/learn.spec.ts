import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { localDatabase } from "../scripts/local-staff.mjs";
import { giveOnly, looksRight, playerId, stateOf } from "./players";

test.use({ actionTimeout: 8000, timezoneId: "Asia/Jerusalem" });

const questionOf = (slug: string) =>
  JSON.parse(readFileSync(`content/cards/${slug}.json`, "utf8")).question as {
    correct: string;
    wrong: string[];
  };

/** A guest with both packs opened and exactly these cards, one of each. */
async function playerWith(page: Page, slugs: string[]) {
  await page.goto("/");
  await page.getByRole("button", { name: /Open your starter pack/ }).click();
  await page.getByRole("button", { name: "Turn over all" }).click();
  await page.getByRole("button", { name: "Open your daily pack" }).last().click();
  await page.getByRole("button", { name: "Turn over all" }).click();
  await expect(page.getByText(/^\+\d+ XP$/).or(page.getByText("All duplicates this time"))).toBeVisible();
  const { data } = await localDatabase()
    .from("cards")
    .select("id, entities!inner(slug)")
    .in("entities.slug", slugs)
    .throwOnError();
  await giveOnly(
    await playerId(page),
    data.map((card) => card.id),
    1,
  );
}

test("three right answers earn a pack", async ({ page }) => {
  test.setTimeout(60_000);
  await playerWith(page, ["japan", "nigeria", "hangul"]);
  const start = (await stateOf(page)).xp;

  await page.goto("/");
  // Midnight in UTC, told in the player's own time: two or three hours later in Jerusalem.
  await expect(page.getByText(/daily pack arrives \w+ [23]:00\sAM/)).toBeVisible();
  await expect(page.getByText("Learning pack: 0 of 3 right answers today")).toBeVisible();
  await page.getByRole("link", { name: /Answer a question about/ }).click();

  const seen: string[] = [];
  for (const n of [1, 2, 3]) {
    const slugIn = (url: URL) => /^\/cards\/(.+)$/.exec(url.pathname)?.[1];
    await page.waitForURL((url) => !!slugIn(url) && !seen.includes(slugIn(url)!));
    const slug = slugIn(new URL(page.url()))!;
    seen.push(slug);
    const { correct, wrong } = questionOf(slug);
    const question = page.locator("#question");
    await expect(question.getByRole("button", { name: correct })).toBeVisible();
    // The facts come first. Reaching the question means they were passed.
    await question.scrollIntoViewIfNeeded();
    await expect.poll(async () => (await stateOf(page)).stages[slug]).toBe("explored");
    if (n === 1) {
      await looksRight(page);
      await question.getByRole("button", { name: wrong[0] }).press("Enter");
      await expect(question.getByText("Not quite.")).toBeVisible();
      await expect(question.getByRole("button", { name: wrong[0] })).toBeDisabled();
      expect((await stateOf(page)).rightToday).toBe(0);
      await looksRight(page);
    }
    await question.getByRole("button", { name: correct }).click();
    await expect(question.getByText("Right!")).toBeVisible();
    await expect(question.getByText("+20 XP")).toBeVisible();
    await expect(page.getByText("Mastered, reached")).toBeAttached();
    if (n < 3) await question.getByRole("link", { name: /Next question/ }).click();
  }
  await looksRight(page);

  const after = await stateOf(page);
  expect(after.xp - start).toBe(3 * 25);
  expect(after.packs.map((pack) => pack.type)).toEqual(["learning"]);

  await page.getByRole("link", { name: "Open your packs" }).click();
  await page.getByRole("button", { name: /Open your learning pack/ }).click();
  await page.getByRole("button", { name: "Turn over all" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("You earned today's learning pack.")).toBeVisible();

  await page.goto("/collection");
  await page.getByRole("link", { name: "See your progress" }).click();
  await expect(page.getByRole("heading", { name: /^Level \d/ })).toBeVisible();
  const reached = page.getByRole("listitem").filter({ hasText: "Reached" });
  await expect(reached.filter({ hasText: "Got it" })).toBeVisible();
  await expect(reached.filter({ hasText: "Learned it, earned it" })).toBeVisible();
  await looksRight(page);
});

test("an answer that gets lost is not paid twice", async ({ page }) => {
  await playerWith(page, ["nintendo"]);
  await page.goto("/cards/nintendo");
  const { correct } = questionOf("nintendo");
  const button = page.locator("#question").getByRole("button", { name: correct });
  await button.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await stateOf(page)).stages.nintendo).toBe("explored");
  await page.route("**/cards/nintendo", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort("connectionreset");
  });
  await button.click();
  await expect(page.getByText("The connection failed.")).toBeVisible();
  const paid = (await stateOf(page)).xp;
  await page.unroute("**/cards/nintendo");
  await button.click();
  await expect(page.getByText("+20 XP")).toBeVisible();
  expect((await stateOf(page)).xp).toBe(paid);
});

test("nothing the browser receives says which answer is right", async ({ page }) => {
  await playerWith(page, ["samsung"]);
  // Every reply passes through here before the browser gets it, so none can be missed.
  const bodies: string[] = [];
  await page.route("**/*", async (route) => {
    if (!["document", "fetch", "xhr"].includes(route.request().resourceType())) return route.continue();
    const response = await route.fetch({ maxRedirects: 0 });
    bodies.push(await response.text());
    await route.fulfill({ response });
  });
  const { correct, wrong } = questionOf("samsung");
  await page.goto("/cards/samsung");
  const question = page.locator("#question");
  await question.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await stateOf(page)).stages.samsung).toBe("explored");
  await question.getByRole("button", { name: wrong[0] }).click();
  await expect(question.getByText("Not quite.")).toBeVisible();
  // Alphabetical order, whichever is right.
  expect((await question.getByRole("button").allTextContents()).sort()).toEqual([correct, ...wrong].sort());
  await page.waitForLoadState("networkidle");
  await page.unrouteAll({ behavior: "wait" });
  const all = bodies.join("\n");
  expect(all).toContain(correct);
  // The word only appears as the verdict on the wrong answer.
  expect(all.match(/\\?"correct\\?":\s*[^,}]+/g)?.map((m) => m.replace(/\\/g, ""))).toEqual([
    '"correct":false',
  ]);

  // Nor does asking the API directly, as a visitor could.
  const api = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false },
    },
  );
  await api.auth.signInAnonymously();
  expect(
    (
      await api
        .schema("private" as "public")
        .from("question_answers" as "cards")
        .select()
    ).error,
  ).not.toBeNull();
  expect((await api.from("card_drafts").select()).data).toEqual([]);
});

test("a visitor sees the card without the game", async ({ page }) => {
  await page.goto("/cards/japan");
  await expect(page.getByRole("heading", { name: "Worth knowing" })).toBeVisible();
  await expect(page.locator("#question")).toHaveCount(0);
  await page.goto("/progress");
  await expect(page.getByText("Your progress starts with your first pack.")).toBeVisible();
});
