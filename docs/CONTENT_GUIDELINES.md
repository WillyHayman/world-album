# Content guidelines

## What makes a good card

- **Quick introduction:** one or two sentences, up to 160 characters, readable in ten seconds.
- **Three to five facts,** up to 140 characters each. At least one should make someone want to tell a friend.
- **One question** that the facts answer. Two believable wrong options, no tricks.
- **Two or more connections** to other cards, at least one in another world.
- **Deep dive:** optional at launch.

Good: "Its longest land border is with Brazil, through French Guiana."
Weak: "It is a beautiful country with a rich history."

## Sources

Every fact needs one primary source, or two independent reputable ones.

| Use | For | Terms |
|---|---|---|
| Official statistics and government sites | Population, area, laws | Check each site |
| Company filings, histories and announcements | Founding, products | Facts only, never their wording |
| UNESCO, World Bank, Unicode, Ethnologue | Languages, heritage, scripts | Check each. Ethnologue data is restricted |
| Wikidata | Finding and cross-checking | Structured data is CC0 |
| Wikipedia | Finding better sources | Text is CC BY-SA 4.0. **Never copy or closely paraphrase it** |

Do not use as sources: AI output, content farms, quote sites, unsourced lists.

Numbers that change carry an "as of" date: speakers, valuations, population. Superlatives ("the largest", "the first") say by what measure and need two sources.

## Workflow

Draft → in review → approved → published → archived.

- Whoever writes a card cannot approve it.
- The reviewer opens every source and confirms it says what the card says.
- AI may suggest facts, questions and links. AI text enters as a draft, marked as such. AI may suggest sources, but each stays marked as unopened until a named person has read the page.
- A card cannot be published without an English title and introduction, three sourced facts, one question, art with a licence, and a rarity.

Recheck yearly; unicorns every three months. Reported mistakes are looked at within three working days, and a card with a serious error is archived until fixed.

## Sensitive subjects

**Countries.** Proposed rule: start with the 193 UN members plus the two UN observer states, which gives the brief's 195. Use the UN's short English names. Territories may appear with their own label. Publish the rule in the app. Do not use maps with borders in the first release. *Willy to confirm.*

**Languages.** Speaker counts always say whether they include second-language speakers. Avoid calling a language a "dialect" where that is contested. Never rank cultures.

**People.** Mention living people only for their public role. No portraits at launch.

**Companies.** Neutral, never promotional or an investment opinion. Say clearly that cards are not made or endorsed by the companies.

**Rarity.** Drawn at random when a card is approved, from the places left in its album, so nobody chooses which country is "common" and a full album always has the planned mix. Look over the result for awkward patterns once an album is complete.

## Images

Record creator, source, licence and credit for every image. Accept original work, public domain, CC0 and CC BY. Avoid CC BY-SA on card art, because share-alike could reach the finished design, and never use NC or ND. A free copyright licence does not clear trademarks, privacy or publicity rights.

Sources: [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing), [Wikimedia content reuse](https://www.mediawiki.org/wiki/Wikimedia_APIs/Content_reuse), [Commons licensing](https://commons.wikimedia.org/wiki/Commons:Licensing).

## Where cards live

Cards are written, reviewed and published at `/admin`. The first 150 cards also exist as files, which feed the local database and can be imported with `pnpm import:build`: one file per card in `content/cards`, artwork in `public/art`, and all sources in `content/sources.json`. `pnpm test` enforces lengths, sourcing and connections, and will not let a card be marked published while anything is missing. Wikis are rejected as sources.

`pnpm review` builds a review sheet that people can use without touching code.

## The prototype's 30 cards

They were written from general knowledge to test the experience and have **not** been checked against sources. They must go through this workflow before any reuse.

## First 150 cards

150 cards are drafted, 25 in each of the six albums. `content/albums.json` holds each card's fixed number in its album. Add new cards at the end, so numbers never move.

**Not yet verified.** They were written from search summaries, because the drafting environment could not open the pages. Every fact lists its sources, and doubts are in its reviewer note. `content/source-checks.json` holds what Claude found when it opened the pages, and the review sheet shows it. A fact counts as supported when one primary page or two independent pages state it, alone or together. It helps the reviewer but does not count as a check. Next steps:

1. A person opens every source and marks each fact.
2. Speakers check the language cards: every card in Languages of the World and Writing Systems.
3. Time the review per card. Use the result to plan the rest.

Recheck before publishing: Razorpay (a stock market listing is expected in early 2027, after which it no longer fits Startup Unicorns), Rappi (a possible sale was reported in December 2026), Discord, Celonis, Toss, Notion and DeepL (possible listings), and the user numbers for Spotify and Bolt.

Eleven of the flags added last come from the flag-icons package (MIT licence, see [Artwork licences](ARTWORK_LICENCES.md)). Letters are outlines from the Noto fonts (SIL Open Font License). Everything else is an original drawing. No company logos are used.
