# Product requirements: MVP

Version 1.1. This reconciles the original brief with the [agreed decisions](PRODUCT_DECISIONS.md) and is the reference for the MVP. Later phases are in the [roadmap](ROADMAP.md).

## What it is

Worldful lets people collect knowledge about the world the way they once collected football stickers. Open a pack, find cards, fill an album, learn something, follow a connection to the next thing.

**Audience:** curious adults and young adults, 16 and over, who like trivia, geography, business, technology and collecting. It is entertainment first, not a school product.

**The difference:** cards connect. Nintendo leads to Japan, Japan to Japanese, Japanese to its three writing systems.

## Principles

1. Collecting drives discovery, and knowledge is the reward.
2. Finishing an album is achievable without paying.
3. Accuracy beats volume.
4. Rarity is a game mechanic, never a judgement on a country, language or person.
5. Facts are never locked away. Anyone can read any published card.

## The loop

Open the daily pack → reveal cards → read → answer questions → earn a learning pack → swap duplicates → finish the album → start the next.

## Requirements

### Explore, no account needed
- Browse categories, albums and cards; search by name; follow links between cards.
- Every published card has its own public, shareable, search-friendly page.
- Card pages show a quick introduction, three to five facts, connections, sources and a "last checked" date.
- Report a mistake from any card.

### Start
- A visitor chooses an album and opens a five-card starter pack without registering. Target: first card within 60 seconds.
- Sign up by email or Google to keep the collection. Age confirmation is part of sign-up.
- One starter pack per person.

### Collect
- One daily pack of three cards. Days follow UTC. Unopened daily packs do not accumulate, and nothing is lost by missing a day.
- The player chooses which album a pack is for. Published odds: 55, 25, 13, 6 and 1 percent.
- Cards are awarded before the reveal animation, so closing the app loses nothing.
- Duplicates are counted and can be swapped for a chosen missing card.
- An album shows owned cards, missing cards, progress and duplicates.
- Completing an album gives XP and a badge, once.

### Learn
- Each card has at least one reviewed question. Three correct answers earn a learning pack of three cards, once a day. Answers carry over to the next day.
- Stages: discovered, collected, explored, mastered.
- A wrong answer costs nothing and can be retried.

### Progress
- XP for new cards, exploring, mastering and finishing albums. XP is never spent and never bought.
- 10–15 achievements, weighted towards exploring several worlds.

### Profile
- Username, avatar from a supplied set, level, collection summary. Private in the MVP.
- Download my data. Delete my account.

### Admin
- Create and edit entities, cards, albums, facts, sources, questions and images.
- Workflow: draft, in review, approved, published, archived. Authors cannot approve their own work.
- Publishing is blocked while something required is missing, and the screen says what.
- Basic numbers, reported mistakes, and an audit log.

## Launch content

| World | Albums | Cards |
|---|---|---:|
| Companies and technology | Technology Giants, Startup Unicorns | 100 |
| Countries and geography | Countries of the World, Landmarks | 100 |
| Languages and cultures | Languages of the World, Writing Systems | 100 |

## Not in the MVP

Trading, friends, public profiles, messaging, leaderboards, coins, payments, subscriptions, sponsored albums, user-made albums, uploads by users, mobile apps, push notifications, a second language, and the other six categories.

## How we know it worked

Measured on 100–300 invited testers. Targets are hypotheses to revise after the first two weeks.

| Signal | Target |
|---|---:|
| Visitors who open the starter pack | 60% |
| Guests who sign up after opening it | 35% |
| Players who open a card's detail page in their first session | 70% |
| Return on day 7 | 20% |
| Return on day 30 | 10% |
| Players who collect from two or more worlds in the first fortnight | 40% |

## Prototype test

Run `prototype/index.html` with 15–25 people, about 20 minutes each, mostly in silence.

1. Hand it over: "Have a look and tell me what this is." Say nothing else.
2. Let them open the pack. Note what they do next, unprompted.
3. Use "Skip to tomorrow" twice.
4. Ask which album they chose and why, what one card taught them, and what they would do tomorrow.
5. Copy the numbers from the Notes page, then reset.

**Go ahead** if at least 70% explain the idea unprompted, 60% open a card without being asked, and half can recall a fact at the end. **Rethink the loop** if people enjoy the packs but ignore the cards: that is a collecting game without the learning.

Prototype albums hold 10 cards, not 50, so it cannot test long-term pacing.
