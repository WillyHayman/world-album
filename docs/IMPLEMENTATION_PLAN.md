# Implementation plan

Vertical slices. Each ends with something a person can use, and does not close until its exit check passes.

**Gate:** application code starts after the prototype test is reviewed. Slice 0 can run alongside it, because it does not depend on the result.

## Slice 0: foundations
Next.js app, strict TypeScript, linting, formatting, CI, environments, Supabase locally, design tokens, translation set-up.

**Exit:** a pull request runs types, lint, unit, database and browser tests, and gets its own preview. A right-to-left test page renders correctly.

**Status:**
- [x] App, strict types, lint, formatting, unit, browser and database tests
- [x] Design tokens and first components, shown at `/styleguide`
- [x] Translation set-up with a mirrored test language, checked by automated tests
- [x] Local database with closed-by-default permissions, and tests that guard them
- [x] CI workflow
- [ ] Preview for every branch (needs the Vercel account)
- [ ] Development and production databases (need the Supabase projects)

## Slice 1: explore
Content tables, access rules, public album and card pages, connections, search. Seeded with the ten pilot cards.

**Exit:** a visitor goes from a search result to a card to a connected card on a phone. Unpublished content is unreachable. Hosting choice confirmed.

**Status:** built and tested locally, started before the prototype test at the owner's request. Still open: hosting, which needs the Supabase and Vercel accounts, and human checks of the ten cards.

## Slice 2: content tools
Admin sign-in, editing, sources, images, review workflow, bulk import.

**Moved up from fifth.** 300 cards take far longer to produce than the software takes to build, so editors need the tool early.

**Exit:** two people take a card from draft to published without help, and cannot skip review.

**Status:** built and tested locally. Two real people still have to try it without help, which needs hosting. Reported mistakes move to Slice 5, when there are visitors to report them.

## Slice 3: collect
Packs, inventory, guest accounts, sign-up, daily pack, album progress, swaps, completion.

Database functions and their tests come first, then the interface.

**Exit:** every test listed in [DATABASE.md](DATABASE.md) passes, including simultaneous requests. A guest opens a pack and keeps the cards after signing up. Cutting the network mid-opening loses nothing.

**Status:** built, and all three exit checks pass locally. Moved out: Google sign-in needs a Google account for the project, and captcha needs a provider key; both come with hosting. Usernames and avatars wait until something shows them. XP moves to Slice 4 as a whole; the ledgers hold what is needed to award it for cards collected before then.

## Slice 4: learn
Questions, stages, learning pack, XP, achievements.

**Exit:** answers are not visible in any network response before answering. No reward can be paid twice.

**Status:** built, and both exit checks pass locally. The questions on the ten pilot cards still need a reviewer, like everything else on them.

## Slice 5: ready for people
Analytics, error tracking, export and deletion, rate limits, performance, accessibility, search metadata, legal pages.

**Exit:** the [security checklist](SECURITY.md) is complete, the performance budget is met, and five new people reach their first card within a minute.

**Status:** built and tested locally. The performance budget is checked by a browser test. Still open, and none of it is code: the five-person test, a Cloudflare account for the captcha, a name and contact address for the legal pages, a lawyer's check of them, a rehearsed backup, and an independent review of the pack, swap and answer functions.

## Slice 6: invited beta
Invitations, 300 published cards, support and correction routine.

**Exit:** four weeks of data and a decision on Phase 2.

## Definition of done
Works end to end, checks permissions in the database, handles empty, slow and failed states, works by keyboard and on a phone, has tests for what could break, sends its events, and the relevant document is updated.

## What is needed to finish Slice 0

| Needed | Who |
|---|---|
| One Supabase project, `worldful-prod`, on the free plan. Created. Development uses local Supabase | Willy |
| A Vercel account for the project | Willy |
| A dedicated cloud environment for this repository: `world-album`. Created | Willy approves, Claude proposes |
| Keys saved in each service's settings, never in chat or GitHub | Willy |

Email and Google sign-in accounts can wait. PostHog and Sentry are not used: see [ANALYTICS.md](ANALYTICS.md).
