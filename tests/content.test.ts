import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { cardSchema, isWellSourced, publishBlockers, sourceSchema, type Card } from "@/content/schema";

const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const sources = z.record(z.string(), sourceSchema).parse(read("content/sources.json"));
const planned = z.record(z.string(), z.string()).parse(read("content/planned.json"));
const files = readdirSync("content/cards").filter((file) => file.endsWith(".json"));
const cards = new Map<string, Card>();
for (const file of files)
  cards.set(file.replace(".json", ""), cardSchema.parse(read(`content/cards/${file}`)));

describe.each([...cards])("%s", (name, card) => {
  it("has a matching file name and its artwork", () => {
    expect(card.slug).toBe(name);
    expect(existsSync(`public${card.image.path}`)).toBe(true);
    // Browsers refuse a whole picture that uses a prefix it never declares.
    const art = readFileSync(`public${card.image.path}`, "utf8");
    for (const [, prefix] of art.matchAll(/\s([a-z]+):[a-z-]+="/g))
      if (prefix !== "xmlns" && prefix !== "xml") expect(art).toContain(`xmlns:${prefix}=`);
  });
  it("supports every fact with known, sufficient sources", () => {
    for (const fact of card.facts) {
      expect(fact.sources.filter((key) => !sources[key])).toEqual([]);
      expect(isWellSourced(fact.sources, sources), fact.id).toBe(true);
    }
  });
  it("connects to real or planned cards, at least one in another world", () => {
    for (const { to } of card.connections) expect(cards.has(to) || to in planned, to).toBe(true);
    expect(card.connections.some(({ to }) => (cards.get(to)?.world ?? card.world) !== card.world)).toBe(true);
  });
  it("is only published when nothing blocks it", () => {
    if (card.status === "published") expect(publishBlockers(card, sources)).toEqual([]);
  });
});

it("gives every card one fixed number in its own album. Add new cards at the end", () => {
  const albums = z.record(z.string(), z.array(z.string())).parse(read("content/albums.json"));
  const listed = Object.entries(albums).flatMap(([album, slugs]) => slugs.map((slug) => `${album}/${slug}`));
  expect(listed.sort()).toEqual([...cards.values()].map((card) => `${card.album}/${card.slug}`).sort());
});

it("has no unused sources", () => {
  const used = new Set([...cards.values()].flatMap((card) => card.facts.flatMap((fact) => fact.sources)));
  expect(Object.keys(sources).filter((key) => !used.has(key))).toEqual([]);
});

it("refuses to treat an unreviewed draft as publishable", () => {
  const draft = { ...cards.get("japan")!, reviewedBy: null, rarity: null };
  expect(publishBlockers(draft, sources)).toContain("No reviewer has approved it");
});

it("does not accept one secondary source, or the same publisher twice", () => {
  const source = { url: "https://a.test", kind: "secondary" as const, found: "2026", openedBy: null };
  const two = { a: { ...source, publisher: "A" }, b: { ...source, publisher: "A" } };
  expect(isWellSourced(["a", "b"], two)).toBe(false);
});
