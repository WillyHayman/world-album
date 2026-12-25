import { createHmac } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { createStaff, LOCAL_PASSWORD } from "../scripts/local-staff.mjs";

/** The code an authenticator app would show right now (RFC 6238). */
function appCode(secret: string) {
  const bits = [...secret]
    .map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0"))
    .join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", key).update(step).digest();
  const start = hash[19]! & 15;
  return String((hash.readUInt32BE(start) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

async function password(page: Page, email: string) {
  await page.goto("/admin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(LOCAL_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Two-factor sign-in" })).toBeVisible();
}

async function firstSignIn(browser: Browser, baseURL: string | undefined, email: string) {
  const page = await (await browser.newContext({ baseURL })).newPage();
  page.setDefaultTimeout(8000);
  await password(page, email);
  await page.getByRole("button", { name: "Set it up" }).click();
  const secret = (await page.locator("code").textContent())!;
  await page.getByLabel("Six-digit code").fill(appCode(secret));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Cards", level: 1 })).toBeVisible();
  return { page, secret };
}

async function looksRight(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

test.use({ actionTimeout: 8000 });

test("nobody gets in without signing in", async ({ page }) => {
  for (const path of ["/admin", "/admin/cards/japan", "/admin/people", "/admin/history"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/sign-in$/);
  }
  await looksRight(page);
});

test("two people take a card from draft to published, and cannot skip review", async ({
  browser,
  baseURL,
}, info) => {
  test.setTimeout(90_000);
  const run = `${info.project.name}-${Date.now().toString(36)}`;
  const emails = {
    writer: `writer-${run}@worldful.test`,
    reviewer: `reviewer-${run}@worldful.test`,
    player: `player-${run}@worldful.test`,
  };
  await createStaff([
    // Both may review, so only the "not your own card" rule can stop the writer.
    { email: emails.writer, name: "Wren Writer", role: "reviewer" },
    { email: emails.reviewer, name: "Robin Reviewer", role: "admin" },
    { email: emails.player, name: "", role: null },
  ]);
  const name = `Test ${run}`;
  const slug = `test-${run}`;

  const { page: writer, secret } = await firstSignIn(browser, baseURL, emails.writer);
  await looksRight(writer);

  await test.step("write", async () => {
    await writer.getByRole("link", { name: "New card" }).click();
    await writer.getByLabel("Name", { exact: true }).fill(name);
    await writer.getByLabel("Kind").selectOption("landmark");
    await writer.getByRole("button", { name: "Save" }).click();
    await expect(writer).toHaveURL(new RegExp(`/admin/cards/${slug}$`));
    await expect(writer.getByText("Write three to five facts.")).toHaveCount(0);
    await expect(writer.getByText("Fact 1: write up to 140 characters.")).toBeVisible();
    await expect(writer.getByRole("button", { name: "Send for review" })).toHaveCount(0);
    await looksRight(writer);

    await writer.getByLabel("Album").selectOption("landmarks");
    await writer.getByLabel("Introduction").fill("Made by a test.");
    for (const n of [1, 2, 3]) {
      const fact = writer.getByRole("group", { name: `Fact ${n}` });
      await fact.getByLabel("Fact", { exact: true }).fill(`Test fact ${n}.`);
      await fact.getByLabel("Source 1 address").fill(`https://example.org/${slug}/${n}`);
      await fact.getByLabel("Publisher").fill("Example Office");
      await fact.getByLabel("Official").check();
    }
    await writer.getByLabel("Question", { exact: true }).fill("Which one is right?");
    await writer.getByLabel("Answered by").selectOption({ index: 1 });
    await writer.getByLabel("Right answer").fill("This");
    await writer.getByLabel("Wrong answer 1").fill("That");
    await writer.getByLabel("Wrong answer 2").fill("Other");
    await writer.getByLabel("Connected card 1").fill("hangul");
    await writer.getByLabel("Reason, up to 80 characters").first().fill("Because");
    await writer.getByLabel("Connected card 2").fill("japan");
    await writer.getByLabel("Reason, up to 80 characters").nth(1).fill("Because");
    await writer.getByLabel("Image").setInputFiles({
      name: "dot.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64",
      ),
    });
    await expect(writer.getByLabel("Replace the image")).toBeEnabled();
    await writer.getByLabel("Credit").fill("A test");
    await writer.getByLabel("Licence").fill("Original");
    await writer.getByRole("button", { name: "Save" }).click();
    await expect(writer.getByText("Saved.")).toBeVisible();
  });

  await test.step("unsaved changes hold back the review", async () => {
    await writer.getByLabel("Introduction").fill("Made by a careful test.");
    await expect(writer.getByRole("button", { name: "Send for review" })).toBeDisabled();
    await writer.getByRole("button", { name: "Save" }).click();
    await writer.getByRole("button", { name: "Send for review" }).click();
    await expect(writer.getByText("someone else must review it")).toBeVisible();
    await expect(writer.getByRole("button", { name: "Approve" })).toHaveCount(0);
    expect((await writer.request.get(`/cards/${slug}`)).status()).toBe(404);
  });

  const { page: reviewer } = await firstSignIn(browser, baseURL, emails.reviewer);

  await test.step("review", async () => {
    await reviewer.getByRole("link", { name, exact: true }).click();
    await expect(reviewer.getByRole("heading", { name: "Your review" })).toBeVisible();
    await expect(reviewer.getByRole("button", { name: "Approve" })).toBeDisabled();
    await looksRight(reviewer);
    for (const n of [1, 2, 3]) {
      await reviewer
        .getByRole("button", { name: `It says this: Example Office, for “Test fact ${n}.”` })
        .click();
      await expect(reviewer.getByText("Confirmed by Robin Reviewer")).toHaveCount(n);
    }
    await reviewer.getByRole("button", { name: "Approve" }).click();
    await reviewer.getByRole("button", { name: "Publish" }).click();
    await expect(reviewer.getByText("Published. Nothing to do.")).toBeVisible();
  });

  await test.step("visitors see it at once, with its uploaded art", async () => {
    const visitor = await (await browser.newContext({ baseURL })).newPage();
    await visitor.goto("/albums/landmarks");
    await visitor.getByRole("link", { name }).click();
    await expect(visitor.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(visitor.getByText("Facts last checked on")).toBeVisible();
    await expect(visitor.getByText("Draft card")).toHaveCount(0);
    const art = visitor.locator("article img");
    await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  await test.step("two editors cannot overwrite each other", async () => {
    await writer.goto(`/admin/cards/${slug}`);
    await writer.getByText("Edit this card").click();
    await reviewer.getByText("Edit this card").click();
    await writer.getByLabel("Introduction").fill("Changed first.");
    await writer.getByRole("button", { name: "Save" }).click();
    await expect(writer.getByText("Visitors still see the previous version")).toBeVisible();
    await reviewer.getByLabel("Introduction").fill("Changed second.");
    await reviewer.getByRole("button", { name: "Save" }).click();
    await expect(reviewer.getByText("Someone else changed this card")).toBeVisible();
    await expect(reviewer.getByLabel("Introduction")).toHaveValue("Changed second.");
  });

  await test.step("archive", async () => {
    await reviewer.reload();
    await reviewer.getByText("Archive this card").click();
    await reviewer.getByLabel("Why?").fill("End of the test");
    await reviewer.getByRole("button", { name: "Archive", exact: true }).click();
    await expect(reviewer.getByText("Archived. Visitors cannot see it.")).toBeVisible();
    expect((await reviewer.request.get(`/cards/${slug}`)).status()).toBe(404);
  });

  await test.step("admin pages are for admins, and everything is accessible", async () => {
    for (const path of [
      "/admin",
      "/admin/people",
      "/admin/albums",
      "/admin/history",
      "/admin/import",
      "/admin/account",
    ]) {
      await reviewer.goto(path);
      await looksRight(reviewer);
    }
    for (const path of ["/admin/people", "/admin/albums"]) {
      await writer.goto(path);
      await expect(writer.getByRole("heading", { name: "There is nothing here" })).toBeVisible();
    }
  });

  await test.step("signing in again asks for a code, and refuses a wrong one", async () => {
    await writer.goto("/admin");
    await writer.getByRole("button", { name: "Sign out" }).click();
    await expect(writer).toHaveURL(/sign-in$/);
    await password(writer, emails.writer);
    await writer.goto("/admin/history");
    await expect(writer).toHaveURL(/two-factor$/);
    const code = appCode(secret);
    await writer.getByLabel("Six-digit code").fill(code === "000000" ? "000001" : "000000");
    await writer.getByRole("button", { name: "Continue" }).click();
    await expect(writer.getByText("That code is not right")).toBeVisible();
    await writer.getByLabel("Six-digit code").fill(appCode(secret));
    await writer.getByRole("button", { name: "Continue" }).click();
    await expect(writer.getByRole("heading", { name: "Cards", level: 1 })).toBeVisible();
  });

  await test.step("an account that is not staff gets nowhere", async () => {
    const page = await (await browser.newContext({ baseURL })).newPage();
    await password(page, emails.player);
    await page.getByRole("button", { name: "Set it up" }).click();
    await page.getByLabel("Six-digit code").fill(appCode((await page.locator("code").textContent())!));
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("This account does not have access")).toBeVisible();
  });
});
