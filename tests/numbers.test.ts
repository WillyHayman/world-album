import { afterEach, describe, expect, it, vi } from "vitest";
import { compareWeeks, returnRate, type Day } from "@/features/editorial/week-numbers";
import { pageOf } from "@/features/stats/page-of";
import { contentPolicy } from "@/lib/csp";

const day = (n: number) => `2026-12-${String(n).padStart(2, "0")}`;

describe("pageOf", () => {
  it.each([
    ["/", { page: "home", slug: "" }],
    ["/albums", { page: "albums", slug: "" }],
    ["/albums/countries", { page: "album", slug: "countries" }],
    ["/cards/japan", { page: "card", slug: "japan" }],
    ["/privacy", { page: "privacy", slug: "" }],
    ["/cards", null],
    ["/account/anything", null],
    ["/a/b/c", null],
  ])("%s", (path, expected) => expect(pageOf(path)).toEqual(expected));
});

describe("the numbers page", () => {
  const days: Day[] = Array.from({ length: 20 }, (_, i) => ({
    day: day(i + 1),
    counts: { packs: 1, collectors: i + 1, joined: 2, returned_1: i ? 1 : 0 },
  }));
  it("compares finished weeks and leaves today out", () => {
    const week = compareWeeks(days, day(20));
    expect(week("packs")).toEqual({ now: 7, before: 7 });
    // Already a count over seven days, so it must not be added up.
    expect(week("collectors")).toEqual({ now: 19, before: 12 });
    expect(week("unknown")).toEqual({ now: 0, before: 0 });
  });
  it("works across months and with no data", () => {
    expect(compareWeeks([{ day: "2026-11-30", counts: { packs: 3 } }], "2026-12-01")("packs").now).toBe(3);
    expect(returnRate([], day(20), 30)).toEqual({ joined: 0, back: 0 });
  });
  it("counts only people who could have come back by now", () => {
    // Joined on the 1st to the 18th, and each day's return is found a day later.
    expect(returnRate(days, day(20), 1)).toEqual({ joined: 36, back: 18 });
  });
});

describe("contentPolicy", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("allows our database and nobody else's", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co/anything");
    expect(contentPolicy()).toContain("connect-src 'self' https://abc.supabase.co;");
  });
  it("refuses unmarked scripts when there is a nonce", () => {
    const scripts = contentPolicy("n1").split("; ")[1];
    expect(scripts).toContain("'nonce-n1' 'strict-dynamic'");
    expect(scripts).not.toContain("unsafe");
  });
});
