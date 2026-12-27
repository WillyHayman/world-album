import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { createStaff, localDatabase } from "../scripts/local-staff.mjs";
import { looksRight, playerId, stateOf, total } from "./players";
import { firstSignIn } from "./staff";

test.use({ actionTimeout: 8000 });

async function firstPack(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /Open your starter pack/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Turn over all" }).click();
  await dialog.getByRole("button", { name: "Done" }).click();
}

test("a guest downloads everything, then deletes everything", async ({ page }) => {
  await firstPack(page);
  const player = await playerId(page);
  const { cards } = await stateOf(page);

  await page.goto("/account");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download my data" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("worldful-my-data.json");
  const data = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(data.account).toMatchObject({ id: player, guest: true, email: null });
  expect(data.cards.map((c: { card: string }) => c.card).sort()).toEqual(cards.map((c) => c.slug).sort());

  await page.getByRole("button", { name: "Delete my collection" }).click();
  await expect(page.getByText("It cannot be undone.")).toBeVisible();
  await looksRight(page);
  await page.getByRole("button", { name: "Keep it" }).click();
  expect(total(await stateOf(page))).toBe(5);
  await page.getByRole("button", { name: "Delete my collection" }).click();
  await page.getByRole("button", { name: "Yes, delete it all" }).click();
  await expect(page.getByText("Everything has been deleted.")).toBeVisible();

  expect(await stateOf(page)).toBeNull();
  const db = localDatabase();
  expect((await db.auth.admin.getUserById(player)).data.user).toBeNull();
  expect((await db.from("card_ledger").select().eq("user_id", player)).data).toEqual([]);
  expect((await page.request.get("/api/me/download")).status()).toBe(401);
  // And they can simply start again.
  await firstPack(page);
  expect(await playerId(page)).not.toBe(player);
});

test("a visitor reports a mistake, once, even when the connection drops", async ({ page }) => {
  const message = `The date looks wrong ${randomUUID()}`;
  await page.goto("/cards/japan");
  await page.getByRole("button", { name: "Report a mistake" }).click();
  await page.getByLabel("What is wrong?").fill(message);
  await looksRight(page);
  // The report arrives, but its answer is lost.
  let lost = false;
  await page.route("**/cards/japan", async (route) => {
    if (route.request().method() !== "POST" || lost) return route.continue();
    lost = true;
    await route.fetch();
    await route.abort();
  });
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("The connection failed.")).toBeVisible();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("An editor will look at it.")).toBeVisible();
  const { data } = await localDatabase().from("card_reports").select().eq("message", message);
  expect(data).toHaveLength(1);
  expect(data![0]).toMatchObject({ status: "open", user_id: null });
});

test("visits are counted without cookies or anything about the visitor", async ({ page, context }) => {
  const sent: { body: string; cookie?: string }[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/count_view"))
      sent.push({ body: request.postData() ?? "", cookie: request.headers().cookie });
  });
  const outside: string[] = [];
  page.on("request", (request) => {
    if (!["localhost", "127.0.0.1", ""].includes(new URL(request.url()).hostname))
      outside.push(request.url());
  });
  await page.goto("/cards/japan?from=somebody@example.com");
  await expect.poll(() => sent.length).toBe(1);
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent.map((s) => JSON.parse(s.body))).toEqual([
    { page: "card", slug: "japan", starts_visit: true },
    { page: "privacy", slug: "", starts_visit: false },
  ]);
  expect(sent.every((s) => !s.cookie)).toBe(true);
  expect(await context.cookies()).toEqual([]);
  expect(outside).toEqual([]);
});

test("the content policy stops foreign scripts and breaks nothing", async ({ page, request }) => {
  const refused: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) refused.push(message.text());
  });
  for (const path of ["/", "/cards/japan", "/search?q=korea", "/admin/sign-in"]) await page.goto(path);
  await expect(page.getByLabel("Email")).toBeEditable();
  expect(refused).toEqual([]);
  await page.goto("/");
  const loaded = await page.evaluate(
    () =>
      new Promise((done) => {
        const script = Object.assign(document.createElement("script"), { src: "https://example.com/x.js" });
        addEventListener("securitypolicyviolation", (event) => done(event.effectiveDirective));
        script.onload = () => done("loaded");
        document.head.append(script);
      }),
  );
  expect(loaded).toBe("script-src-elem");
  const admin = (await request.get("/admin/sign-in")).headers()["content-security-policy"];
  expect(admin).toMatch(/script-src 'self' 'nonce-[\w-]+' 'strict-dynamic'/);
  expect(admin!.split(";")[1]).not.toContain("unsafe-inline");
});

test("search engines stay out until launch, and links have a preview", async ({ page, request }) => {
  await page.goto("/cards/japan");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/cards\/japan$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Japan/);
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(new URL(image!).pathname)).ok()).toBe(true);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("<loc>");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
});

test("a broken page tells us, and only our own pages can", async ({ page, request }) => {
  await page.goto("/about");
  const [reply] = await Promise.all([
    page.waitForResponse("**/api/problem"),
    page.evaluate(() => {
      setTimeout(() => {
        throw new Error("made up for a test");
      });
    }),
  ]);
  expect(reply.status()).toBe(204);
  expect(JSON.parse(reply.request().postData()!)).toMatchObject({
    message: "Error: made up for a test",
    page: "/about",
  });
  expect((await request.post("/api/problem", { data: { message: "spam" } })).status()).toBe(403);
});

test("public pages stay small", async ({ page, request }) => {
  for (const path of ["/", "/cards/japan"]) {
    const html = await (await request.get(path)).text();
    await page.goto(path, { waitUntil: "networkidle" });
    const scripts = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((r) => new URL(r.name).pathname.endsWith(".js"))
        .map((r) => [new URL(r.name).pathname, (r as PerformanceResourceTiming).encodedBodySize] as const),
    );
    const size = (list: typeof scripts) => list.reduce((sum, [, bytes]) => sum + bytes, 0) / 1000;
    // The budget is for the page itself. Next.js then fetches ahead what the links on it may need.
    const own = size(scripts.filter(([name]) => html.includes(name)));
    expect(own).toBeGreaterThan(50);
    expect(own).toBeLessThan(200);
    expect(size(scripts)).toBeLessThan(250);
  }
});

test("an editor reads the numbers and closes a report", async ({ browser, baseURL, request }, info) => {
  test.setTimeout(60_000);
  const email = `reader-${info.project.name}-${Date.now().toString(36)}@worldful.test`;
  await createStaff([{ email, name: "Rae Reader", role: "editor" }]);
  const message = `Wrong capital ${randomUUID()}`;
  await localDatabase().rpc("report_card", { report_id: randomUUID(), card_slug: "japan", message });
  const { page } = await firstSignIn(browser, baseURL, email);

  await page.getByRole("link", { name: /Reported mistakes to look at: \d/ }).click();
  const report = page.getByRole("listitem").filter({ hasText: message });
  await expect(report.getByRole("link", { name: "Japan" })).toBeVisible();
  await looksRight(page);
  await report.getByRole("button", { name: "Fixed" }).click();
  await expect(report).toBeHidden();
  await page.getByText(/^Closed: \d/).click();
  await expect(report.getByText(/Fixed by Rae Reader/)).toBeVisible();

  await page.getByRole("link", { name: "Numbers" }).click();
  await expect(page.getByRole("heading", { name: "Weekly Meaningful Collectors" })).toBeVisible();
  await expect(page.getByRole("row", { name: /^Today so far/ })).toBeVisible();
  await expect(page.getByRole("row", { name: /^Japan \d/ })).toBeVisible();
  await looksRight(page);
  // Nobody else gets a look.
  await request.get("/admin/numbers").then((r) => expect(r.url()).toMatch(/sign-in$/));
});
