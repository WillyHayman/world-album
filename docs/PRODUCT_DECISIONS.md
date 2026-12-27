# Product decisions

Decisions the product rests on. Change one here first, then in the document it affects.

## Agreed

| # | Decision | Why |
|---|---|---|
| 1 | Test a clickable prototype with 15–25 people before building the MVP | The brief asks for validation first but also for immediate building. The core risk is whether people enjoy this, and a prototype answers that cheaply |
| 2 | Launch with three worlds, two 50-card albums each: Technology Giants, Startup Unicorns, Countries, Landmarks, Languages, Writing Systems | The original six-album list and the three-world recommendation conflicted. Three connected worlds show off the connections between cards |
| 3 | Packs are opened for a chosen album, and duplicates can be swapped for a chosen missing card | Without it, albums are practically impossible to finish. See the model below |
| 4 | Minimum age 16 for the beta, subject to legal review | 16 is the highest age of digital consent under GDPR Article 8, so one rule covers every EU country |
| 5 | Original illustrations, company names in plain text, flags and licensed photos. No logos, no portraits of living people | Trademark and publicity rights apply to collectible products even when an image's copyright licence allows reuse |
| 6 | English at launch. Data and layout ready for Hebrew and right-to-left from day one | Retrofitting translation and direction is expensive. Translating 300 cards before validation is wasteful |
| 7 | One Next.js app with an `/admin` area. No monorepo | One deployable product, one team |
| 8 | Rarity belongs to the card | Cards are owned globally. If rarity sat on the album, one owned card could be both common and legendary |
| 9 | The product is called **Worldful** (was World Album) | Shorter, warmer and easier to protect. Trademark and domain checks are still to do |

Also confirmed from the brief: entertainment first; one entity can have several card editions; cards are owned globally and count in every album that contains them; collecting and learning are separate progressions; no paid random packs; no user-made albums; every published fact has a source and a correction route.

## The pack economy

The original rules make albums unfinishable. `models/pack_economy.py` simulates 400 players per row: 300 cards, a 5-card starter pack, one 3-card daily pack, every day played.

| Rules | Half an album | Whole album (median) | Slowest 10% |
|---|---:|---:|---:|
| Original odds, packs drawn from the whole catalogue | 68 days | **575 days** | 1,321+ days |
| Packs drawn from a chosen album | 10 days | 95 days | 202+ days |
| **Chosen album plus duplicate swaps (adopted)** | 8 days | **29 days** | 33+ days |
| Adopted rules plus a daily learning pack | 4 days | **15 days** | 16+ days |

- **Swap price** in duplicates: common 2, uncommon 3, rare 4, epic 6, legendary 8.
- **Cards per 50-card album:** 22 common, 14 uncommon, 8 rare, 4 epic, 2 legendary.
- **Learning pack:** answer three card questions correctly to earn one, at most one a day. Up to two extra right answers carry over, so a missed day costs nothing. Learning halves the time to finish, which makes "knowledge is the reward" true in the rules, not only in the copy.
- These are starting values. They live in the database, not in code.

The model assumes perfect attendance. Someone who plays every other day takes about twice as long.

## Conflicts found in the brief, and how they are resolved

| Conflict | Resolution |
|---|---|
| "Standard packs earned with XP or coins", but no economy until the loop is validated | No coins. XP is never spent. The learning pack replaces the XP-bought pack |
| First reward within a minute, but registration comes before the first pack | Visitors open the starter pack as a guest. Signing up keeps the cards. Guest collections expire after 30 days |
| Daily challenge appears on the home screen but is a Phase 2 feature | The learning pack is the MVP's daily goal |
| Trading is described as a core retention tool but arrives in Phase 2 | Duplicate swaps carry the MVP |
| Album progress stored as a percentage, but must never be wrong | Calculated from owned cards. Only the one-time completion reward is stored |
| Quiz questions table holds the right answer next to the question | Answers live in a private table that browsers cannot read |
| "Limited editions" versus permanent access to knowledge | Editions can retire from packs. Their pages stay public |
| Mastery is described both as levels and as answers | Discovered (seen), Collected (owned), Explored (deep dive opened), Mastered (questions passed) |

## Risks worth knowing now

1. **Content is the critical path, not code.** 300 cards with three to five facts each means 900 to 1,500 sourced facts. At an assumed 45–60 minutes of editorial work per card, that is roughly 225–300 hours of people's time. Time the first ten cards to replace this guess.
2. **EU rules are moving.** The European Commission's Digital Fairness Act proposal of 11 November 2026 addresses paid variable rewards, with reports naming collectible card packs: published odds and an off switch for everyone, and no sale to minors. It also targets features that penalise people for not returning. It is not law yet. We comply by design: no paid random packs, published odds, no streak penalties.
3. **Unicorn data goes stale.** Valuations change and the well-known lists are proprietary. Each card shows an "as of" date and draws on public announcements.
4. **"Countries" is political.** We need one published rule for what counts and how disputed places are named. See the content guidelines.

## Still open

| Question | Owner | Needed by | Recommendation |
|---|---|---|---|
| Legal review: age, terms, privacy, company names on cards | Willy with counsel | Before beta | Start during prototype testing |
| Which 50 countries come first | Willy | Before content production | Spread evenly across regions, not by size |
| Who writes and who reviews cards | Willy | Before content production | Two different people for every card |
| Hosting | Technical lead | Slice 1 | Vercel for the beta. See architecture |
| Trademark and domain checks for "Worldful" | Willy | Before beta | Trademark first, then the domain. If either fails, the alternatives are below |

## Naming

"World Album" says what it is, but it is generic, hard to protect, and sits among the many World Cup sticker-album apps in search.

| Candidate | For | Against | First web search |
|---|---|---|---|
| **Worldful** (chosen) | Short, warm, ownable. A world, and an album that gets full | Slightly abstract without a tagline | No product found with this name |
| Got Got Need | The playground swapping chant. Instantly right for collectors | Mostly a British phrase, weak on knowledge, odd in translation | No app found with this name |
| Terrafolio | Earth plus portfolio of cards | Sounds like geography or investing | No product found with this name |
| Mundipack | Says packs, works across Romance languages | Sounds like a packaging company | No product found with this name |

Rejected: Wonderfolio, already an investing app. These were quick web searches, not trademark or domain checks. The app keeps its name in one file, `lib/brand.ts`.

## Sources

- [Commission proposal for a Digital Fairness Act](https://commission.europa.eu/document/download/0575d59f-554f-4a9e-b54b-e6b717175809_en?filename=Proposal+for+a+Digital+Fairness+Act.pdf), [Osborne Clarke summary](https://www.osborneclarke.com/insights/proposed-eu-digital-fairness-act-targets-addictive-design-dark-patterns-and-unfair). Read through search summaries, not in full. Counsel should check the text.
- [GDPR Article 8](https://gdpr.algolia.com/gdpr-article-8)
- [Commons: reusing content outside Wikimedia](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)
