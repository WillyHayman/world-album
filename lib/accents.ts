/** Background classes for album accents and card tints. Written out so Tailwind can find them. */
export const ACCENTS: Record<string, string> = {
  butter: "bg-butter",
  rose: "bg-rose",
  mint: "bg-mint",
  sky: "bg-sky",
  apricot: "bg-apricot",
};
const TINTS = Object.values(ACCENTS);

/** Neighbouring numbers get different tints, like countries on a school map. */
export const tintOf = (number: number) =>
  TINTS[(((number - 1) % TINTS.length) + TINTS.length) % TINTS.length];

/** A steady tint for a card shown outside an album. */
export const tintFor = (slug: string) => tintOf([...slug].reduce((sum, c) => sum + c.charCodeAt(0), 1));
