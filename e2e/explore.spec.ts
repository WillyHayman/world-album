import { expect, test } from "@playwright/test";

test("a visitor goes from search to a card to a connected card", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "Search" }).click();
  await page.getByRole("searchbox").fill("hangool");
  await page.getByRole("button", { name: "Search" }).click();
  await page
    .getByRole("main")
    .getByRole("link", { name: /Hangul/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hangul" })).toBeVisible();
  await page.getByRole("link", { name: /South Korea/ }).click();
  await expect(page).toHaveURL(/\/cards\/south-korea$/);
  await expect(page.getByRole("heading", { level: 1, name: "South Korea" })).toBeVisible();
});

test("a visitor goes from the album list to an album to a card", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "Albums" }).click();
  await page.getByRole("link", { name: /Countries of the World/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Countries of the World");
  await page.getByRole("link", { name: /Japan/ }).click();
  await expect(page).toHaveTitle("Japan | Worldful");
});

test("unchecked cards say so, and never claim a check date", async ({ page }) => {
  await page.goto("/cards/japan");
  await expect(page.getByText("have not been checked")).toBeVisible();
  await expect(page.getByText("last checked on")).toHaveCount(0);
});

test("all artwork loads", async ({ page }) => {
  await page.goto("/cards/japan");
  const images = page.locator("main img");
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await images.count()).toBeGreaterThan(1);
});

test("search text is shown as text, never run", async ({ page }) => {
  await page.goto(`/search?q=${encodeURIComponent("<img src=x onerror=alert(1)>")}`);
  await expect(page.getByRole("heading", { level: 2 })).toContainText("<img src=x");
  await expect(page.locator("main img")).toHaveCount(0);
});

test("search works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/search");
  await page.getByRole("searchbox").fill("nigeria");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: /Nigeria/ })
      .first(),
  ).toBeVisible();
  await context.close();
});

test("every kind of page has the tab icon", async ({ page, request }) => {
  for (const path of ["/about", "/admin/sign-in", "/nothing-here"]) {
    await page.goto(path);
    const icons = await page
      .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
    expect(icons, path).toHaveLength(3);
    for (const icon of icons) expect((await request.get(icon)).headers()["content-type"]).toMatch(/^image\//);
  }
});
