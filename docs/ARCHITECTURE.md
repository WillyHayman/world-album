# Architecture

One Next.js application, one Supabase project, Postgres as the referee.

```text
Browser ── reads ──> Next.js (server-rendered public pages, /admin)
   │                      │
   │                      └── publishable key + the user's session ──┐
   └── actions ──> Next.js server actions ── call ──> Postgres functions
                                                      (open pack, answer, swap)
                                                      Row Level Security on every table
```

## Decisions

**Game rules live in Postgres functions.** Opening a pack touches entitlements, inventory, XP and history together. One database transaction makes that all-or-nothing. It also means the rules hold however the request arrives. Edge Functions would add a network hop and lose the transaction, so the MVP uses none.

**No monorepo.** One app needs no workspace tooling. Feature folders keep boundaries clear enough to extract packages when a mobile app arrives.

**Admin is a route group,** protected by role in the database as well as the interface.

**Guests are real, anonymous Supabase users.** A guest's pack goes through the same code as everyone else's, and signing up converts the same account. Bots are the cost: a captcha and per-address rate limits guard guest creation, and unused guests are deleted after 30 days.

**Public pages are cached.** Card and album pages are the same for everyone and refresh when an editor publishes. Personal progress loads separately, so no one's data enters a shared cache.

## Stack

| Layer | Choice | Note |
|---|---|---|
| App | Next.js 16, React, strict TypeScript | npm's current release is 16.5.3 |
| Styling | Tailwind CSS with our own components | Logical properties only (`ms-`, `pe-`, `text-start`) for right-to-left |
| Data and sign-in | Supabase Postgres, Auth, Storage | Use the new publishable and secret keys. The old `anon` and `service_role` keys are being retired |
| Validation | Zod on the server, constraints in the database | |
| Translation | `next-intl`, English messages only at launch | Address decides the language: `/` is English, `/he` would be Hebrew |
| Tests | Vitest, pgTAP, Playwright | |
| Held back on purpose | TypeScript 6.0, ESLint 9 | Next's lint rules do not support TypeScript 7 or ESLint 10 yet |
| Errors, analytics | Vercel's logs, and counts in our own database | No outside company sees what players do |
| Email | Brevo or equivalent | Its own account, sign-in messages only |

## Hosting

**Recommendation: Vercel for the beta, on a paid plan because this is commercial.**

The brief preferred Cloudflare unless the adapter adds complexity. Right now it does. Cloudflare's documentation points new Next.js apps to vinext, its own newer implementation, and keeps the OpenNext adapter for existing apps. OpenNext does not support Node.js middleware. Neither is a comfortable base for a first launch.

To keep the door open: no Vercel-only storage, queues or scheduling. Scheduled jobs use `pg_cron`. Revisit after the beta if cost or speed calls for it.

Sources: [Cloudflare guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/), [Vercel comparison](https://vercel.com/kb/guide/next-js-on-vercel-vs-cloudflare). Both read through search summaries, so recheck in Slice 1.

## Repository

```text
app/            (public)  (player)  admin/  api/
features/       albums cards packs collection learning profile
components/     shared interface parts
lib/            supabase, analytics, i18n
messages/       en.json
supabase/       migrations/  tests/  seed.sql
content/        card source files and their schema
e2e/            Playwright
prototype/      the discovery prototype; not imported by the app
docs/
```

Rule: a feature may import from `components` and `lib`, never from another feature's internals.

## Environments

| | App | Database |
|---|---|---|
| Local | `next dev` | Supabase CLI |
| Development | Your own computer, and CI | Local Supabase, a full copy of the real thing |
| Production | Main branch, manual promotion | `worldful-prod` |

**One hosted project, on the free plan** (decided 27 December 2026, for budget). Every database change is tested locally and in CI before it reaches it. Until real players arrive it also serves as the test site. Before inviting anyone: deploy only from a `main` branch, clear the test data, and move to a paid plan or arrange backups, because free projects have no automatic backups and pause after a week without use.

Migrations move forward only and are applied by CI. Database types are generated and never edited by hand.

## Hard to change later, so settled now

- **IDs** are UUIDs. Public addresses use slugs, and old slugs redirect.
- **Text people read** lives in translation tables keyed by locale.
- **Entities are separate from cards,** so new editions reuse knowledge.
- **Inventory has a ledger.** Balances can be rebuilt and disputes explained.
- **Rules are data:** odds, swap prices, pack sizes and XP values.

## Performance budget

On a mid-range phone over 4G: main content within 2.5 seconds, pack opening responds within 300 ms, under 200 KB of JavaScript on public pages, card images under 60 KB.
