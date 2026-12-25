// Writes content/import.json, a file the editors' tool can import. Usage: pnpm import:build
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { toDoc } from "./card-doc.mjs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const sources = read("content/sources.json");
const cards = readdirSync("content/cards").map((file) => read(`content/cards/${file}`));
const list = cards.map((card) => ({
  slug: card.slug,
  aiAssisted: card.draftedBy === "ai",
  doc: toDoc(card, sources),
}));
writeFileSync("content/import.json", JSON.stringify(list, null, 2));
console.log(`Wrote ${list.length} cards to content/import.json`);
