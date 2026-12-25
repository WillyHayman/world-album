import { z } from "zod";

/**
 * The shape of a card while it is being written. Unfinished cards are fine here: what a card needs before
 * review is decided in one place only, the database (private.content_problems).
 */
export const KINDS = ["company", "country", "landmark", "language", "writing_system"] as const;

export const kindName = (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1).replace("_", " ");

const text = (max: number) => z.string().trim().max(max).default("");
const sourceSchema = z.object({ url: text(500), publisher: text(120), primary: z.boolean().default(false) });
const factSchema = z.object({
  key: text(80),
  text: text(400),
  asOf: z
    .string()
    .trim()
    .max(10)
    .nullish()
    .transform((value) => value || null),
  /** For editors and reviewers only. Never published. */
  note: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((value) => value || null),
  sources: z.array(sourceSchema).max(6).default([]),
});

export const cardDocSchema = z.object({
  name: text(100),
  kind: z.enum(KINDS).default("company"),
  album: text(80),
  intro: text(400),
  facts: z.array(factSchema).max(5).default([]),
  question: z
    .object({
      factKey: text(80),
      text: text(300),
      correct: text(120),
      wrong: z.tuple([text(120), text(120)]).default(["", ""]),
    })
    .prefault({}),
  links: z
    .array(z.object({ to: text(80), note: text(200) }))
    .max(8)
    .default([]),
  image: z.object({ path: text(200), credit: text(300), licence: text(120) }).prefault({}),
});

export type CardDoc = z.infer<typeof cardDocSchema>;
export type Fact = CardDoc["facts"][number];

/** Keys are random, so a new fact never takes over the identity of one that was removed. */
export const emptyFact = (): Fact => ({
  key: `f-${Math.random().toString(36).slice(2, 10).padEnd(8, "0")}`,
  text: "",
  asOf: null,
  note: null,
  sources: [{ url: "", publisher: "", primary: false }],
});

export function blankDoc(album = ""): CardDoc {
  const doc = cardDocSchema.parse({ album });
  return {
    ...doc,
    facts: [emptyFact(), emptyFact(), emptyFact()],
    links: [
      { to: "", note: "" },
      { to: "", note: "" },
    ],
  };
}

/** "Côte d'Ivoire" becomes "cote-divoire". */
export const toSlug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export const importSchema = z
  .array(z.object({ slug: z.string(), aiAssisted: z.boolean().default(false), doc: cardDocSchema }))
  .min(1)
  .max(500);
