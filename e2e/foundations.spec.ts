import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const path of [
  "/",
  "/styleguide",
  "/albums",
  "/albums/writing-systems",
  "/cards/south-korea",
  "/collection",
  "/account",
  "/progress",
  "/about",
  "/privacy",
  "/terms",
  "/search?q=korea",
  "/search?q=zzzzzz",
  "/ar-XB",
  "/ar-XB/cards/south-korea",
  "/ar-XB/account",
  "/ar-XB/progress",
  "/ar-XB/terms",
  "/ar-XB/styleguide",
]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} is accessible and fits the screen in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
}

test("the right-to-left page is truly mirrored", async ({ page }) => {
  const numberSide = async (path: string) => {
    await page.goto(path);
    const card = page.locator(".aspect-5\\/7").first();
    const [box, number] = [await card.boundingBox(), await card.locator("span").first().boundingBox()];
    return number!.x + number!.width / 2 < box!.x + box!.width / 2 ? "left" : "right";
  };
  expect(await numberSide("/styleguide")).toBe("left");
  expect(await numberSide("/ar-XB/styleguide")).toBe("right");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("unknown languages and pages return 404", async ({ request }) => {
  for (const path of ["/xx/styleguide", "/nope", "/albums/nope", "/cards/nope", "/cards/Bad%20Slug"])
    expect((await request.get(path)).status()).toBe(404);
});

test("health and security headers are in place", async ({ request }) => {
  const health = await request.get("/api/health");
  expect(await health.json()).toMatchObject({ app: "ok" });
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-powered-by"]).toBeUndefined();
});
