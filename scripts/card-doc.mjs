// Turns a card file from content/cards into the shape the editors' tool works with.
export const toDoc = (card, sources) => ({
  name: card.name,
  kind: card.kind.replace(" ", "_"),
  album: card.album,
  intro: card.intro,
  facts: card.facts.map((fact) => ({
    key: fact.id,
    text: fact.text,
    asOf: fact.asOf,
    note: fact.reviewerNote,
    sources: fact.sources.map((key) => ({
      url: sources[key].url,
      publisher: sources[key].publisher,
      primary: sources[key].kind === "primary",
    })),
  })),
  question: {
    factKey: card.question.factId,
    text: card.question.text,
    correct: card.question.correct,
    wrong: card.question.wrong,
  },
  links: card.connections.map((link) => ({ to: link.to, note: link.because })),
  image: card.image,
});
