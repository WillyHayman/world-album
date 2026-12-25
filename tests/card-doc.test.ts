import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blankDoc, cardDocSchema, importSchema, kindName, toSlug } from "../features/editorial/card-doc";
import { toDoc } from "../scripts/card-doc.mjs";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));

describe("cards in the editors' tool", () => {
  it.each(readdirSync("content/cards"))("%s survives import unchanged", (file) => {
    const card = read(`content/cards/${file}`);
    const doc = toDoc(card, read("content/sources.json"));
    expect(importSchema.parse([{ slug: card.slug, aiAssisted: true, doc }])[0]?.doc).toEqual(doc);
  });
  it("opens an empty or half-written card", () => {
    expect(cardDocSchema.parse({}).question.wrong).toEqual(["", ""]);
    expect(cardDocSchema.parse({ facts: [{ text: "x" }] }).facts[0]?.sources).toEqual([]);
  });
  it("gives every new fact its own key", () => {
    const keys = [...blankDoc().facts, ...blankDoc().facts].map((fact) => fact.key);
    expect(new Set(keys).size).toBe(6);
    expect(keys.every((key) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(key))).toBe(true);
  });
  it("makes clean addresses and names", () => {
    expect(toSlug("Côte d'Ivoire")).toBe("cote-divoire");
    expect(toSlug("  São Tomé & Príncipe ")).toBe("sao-tome-principe");
    expect(toSlug("한글")).toBe("");
    expect(kindName("writing_system")).toBe("Writing system");
  });
});
