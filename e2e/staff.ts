import { createHmac } from "node:crypto";
import { type Browser, expect, type Page } from "@playwright/test";
import { LOCAL_PASSWORD } from "../scripts/local-staff.mjs";

/** The code an authenticator app would show right now (RFC 6238). */
export function appCode(secret: string) {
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

export async function password(page: Page, email: string) {
  await page.goto("/admin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(LOCAL_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Two-factor sign-in" })).toBeVisible();
}

export async function firstSignIn(browser: Browser, baseURL: string | undefined, email: string) {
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
