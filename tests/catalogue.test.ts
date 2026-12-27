import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatPartialDate, isSlug, pick } from "../features/catalogue/text";
import { buildSeed } from "../scripts/build-seed.mjs";

describe("catalogue text", () => {
  it("never invents a precision the date does not have", () => {
    expect(formatPartialDate("2026", "en")).toBe("2026");
    expect(formatPartialDate("2026-07", "en")).toBe("July 2026");
    expect(formatPartialDate("2026-07-01", "en")).toBe("July 1, 2026");
  });
  it("falls back to English", () => {
    const rows = [{ locale: "en", name: "Japan" }];
    expect(pick(rows, "he")?.name).toBe("Japan");
    expect(pick(rows, "ar-XB")?.name).toBe("Japan");
    expect(pick([], "en")).toBeUndefined();
  });
  it("accepts only clean slugs", () => {
    expect(["south-korea", "a1"].every(isSlug)).toBe(true);
    expect(["", "Bad", "a--b", "-a", "a,b", "a".repeat(81)].some(isSlug)).toBe(false);
  });
});

describe("seed", () => {
  it("matches the card files. If this fails, run: pnpm seed:build", () => {
    expect(readFileSync("supabase/seed.sql", "utf8")).toBe(buildSeed());
  });
  it("can add one card to a database that already has the others", () => {
    const sql = buildSeed(["japan"]);
    expect(sql).toContain("'/art/japan.svg'");
    expect(sql).not.toContain("'/art/nigeria.svg'");
  });
});
