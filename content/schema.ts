import { z } from "zod";
import { RARITIES } from "../lib/rarity";

/** The rules in docs/CONTENT_GUIDELINES.md, enforced. */

export const ALBUMS = {
  "technology-giants": "companies",
  "startup-unicorns": "companies",
  "countries-of-the-world": "countries",
  landmarks: "countries",
  "languages-of-the-world": "languages",
  "writing-systems": "languages",
} as const;

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const when = z.string().regex(/^\d{4}(-\d{2}){0,2}$/);

export const sourceSchema = z.strictObject({
  url: z
    .url({ protocol: /^https$/ })
    .refine((url) => !/wiki(pedia|wand)|fandom/i.test(url), "Find the source behind the wiki"),
  publisher: z.string().min(1),
  kind: z.enum(["primary", "secondary"]),
  found: when,
  /** The person who opened the page and confirmed it. Never filled in by AI. */
  openedBy: z.string().min(1).nullable(),
});

export const cardSchema = z
  .strictObject({
    slug,
    name: z.string().min(1).max(40),
    kind: z.enum(["company", "country", "landmark", "language", "writing system"]),
    world: z.enum(["companies", "countries", "languages"]),
    album: z.enum(Object.keys(ALBUMS) as [keyof typeof ALBUMS]),
    status: z.enum(["draft", "in_review", "approved", "published", "archived"]),
    draftedBy: z.string().min(1),
    reviewedBy: z.string().min(1).nullable(),
    rarity: z.enum(RARITIES).nullable(),
    intro: z.string().min(1).max(160),
    facts: z
      .array(
        z.strictObject({
          id: slug,
          text: z.string().min(1).max(140),
          asOf: when.nullable(),
          sources: z.array(z.string()).min(1),
          reviewerNote: z.string().nullable(),
        }),
      )
      .min(3)
      .max(5),
    question: z.strictObject({
      factId: slug,
      text: z.string().min(1).max(120),
      correct: z.string().min(1),
      wrong: z.array(z.string().min(1)).length(2),
    }),
    connections: z.array(z.strictObject({ to: slug, because: z.string().min(1).max(80) })).min(2),
    image: z.strictObject({ path: z.string(), credit: z.string().min(1), licence: z.string().min(1) }),
  })
  .refine((card) => ALBUMS[card.album] === card.world, "The album belongs to another world")
  .refine(
    (card) => card.facts.some((fact) => fact.id === card.question.factId),
    "The question needs a fact behind it",
  )
  .refine(
    (card) => card.reviewedBy === null || card.reviewedBy !== card.draftedBy,
    "Authors cannot approve their own card",
  );

export type Card = z.infer<typeof cardSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Sources = Record<string, Source>;

/** One primary source, or two independent others. */
export const isWellSourced = (keys: string[], sources: Sources) =>
  keys.some((key) => sources[key]?.kind === "primary") ||
  new Set(keys.map((key) => sources[key]?.publisher).filter(Boolean)).size >= 2;

/** Everything still standing between a card and publication. */
export function publishBlockers(card: Card, sources: Sources): string[] {
  const unopened = new Set(card.facts.flatMap((f) => f.sources).filter((key) => !sources[key]?.openedBy));
  return [
    !card.reviewedBy && "No reviewer has approved it",
    !card.rarity && "Rarity has not been drawn",
    unopened.size > 0 && `${unopened.size} sources not opened by a person`,
    ...card.facts
      .filter((fact) => !isWellSourced(fact.sources, sources))
      .map((fact) => `Fact "${fact.id}" needs a primary source or two independent ones`),
  ].filter((blocker): blocker is string => typeof blocker === "string");
}
