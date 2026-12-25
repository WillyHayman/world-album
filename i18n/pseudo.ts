type Messages = { [key: string]: string | Messages };

const ACCENTS: Record<string, string> = {
  a: "á",
  e: "é",
  i: "í",
  o: "ó",
  u: "ú",
  A: "Á",
  E: "É",
  I: "Í",
  O: "Ó",
  U: "Ú",
};
const RLO = "\u202e";
const PDF = "\u202c";

/** Accents and mirrors text but leaves {placeholders} untouched. Plural syntax is not supported. */
export function pseudoText(text: string): string {
  return text
    .split(/(\{[^}]*\})/)
    .map((part) =>
      part.startsWith("{") || !part ? part : RLO + part.replace(/[aeiou]/gi, (c) => ACCENTS[c] ?? c) + PDF,
    )
    .join("");
}

export function pseudoMessages<T extends Messages>(messages: T): T {
  return Object.fromEntries(
    Object.entries(messages).map(([key, value]) => [
      key,
      typeof value === "string" ? pseudoText(value) : pseudoMessages(value),
    ]),
  ) as T;
}
