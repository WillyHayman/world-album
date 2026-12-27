# Worldful

Collect the world. A collectible knowledge platform: open packs, fill albums, learn as you go.

**Status:** visitors can browse, search, open packs, fill albums, swap duplicates, answer questions to earn more packs, and keep their collection with an email address (Slices 1, 3 and 4). Editors can write, review and publish cards at `/admin` (Slice 2). Everyone can report mistakes, download their data and delete their account, and editors see the numbers (Slice 5). The site is up for testing with unchecked cards, and hidden from search engines.

| Start here | What it holds |
|---|---|
| [Product decisions](docs/PRODUCT_DECISIONS.md) | What was decided, why, and what is still open |
| [PRD](docs/PRD.md) | What the MVP is and is not |
| [Implementation plan](docs/IMPLEMENTATION_PLAN.md) | Slices, exit checks, what is needed to start |
| [Roadmap](docs/ROADMAP.md) | Phases and the evidence that unlocks each one |
| [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [Security](docs/SECURITY.md) | How it is built |
| [Design system](docs/DESIGN_SYSTEM.md) · [Content guidelines](docs/CONTENT_GUIDELINES.md) · [Analytics](docs/ANALYTICS.md) | How it looks, what it says, what it measures |

## Run it

Needs Node 22, pnpm and, for the database, Docker.

```bash
pnpm install
```

```bash
pnpm dev
```

The app opens at `localhost:3000`, with the building blocks at `/styleguide`. It runs without a database, but then there are no albums to show.

| Command | What it does |
|---|---|
| `pnpm check` | Formatting, lint, types and unit tests |
| `pnpm test:e2e` | Browser tests, needing local Supabase: accessibility, screen fit, right-to-left |
| `pnpm db:start`, `pnpm db:test` | Local database and its security tests |
| `pnpm supabase:start`, then `pnpm supabase:env` | Local Supabase with the first fifty cards, and the app pointed at it |
| `pnpm staff:local` | Test accounts for `/admin`, in the local database only |
| `pnpm import:build` | Turn `content/cards` into a file the editors' tool can import |
| `pnpm seed:build`, then `pnpm db:reset` | Load changed cards from `content/` |
| `pnpm db:types` | Regenerate database types after a migration |

Emails sent by local Supabase, such as sign-in codes, arrive at `localhost:54324`.

If Supabase images will not download, set `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`.
To preview the mirrored test language at `/ar-XB`, set `ENABLE_PSEUDO_LOCALE=true`.

## Set up a new database

1. In Supabase, under Project Settings, Integrations, connect this repository with working directory `.` and turn on "Deploy to production". Every push to the chosen branch then applies new migrations. It does not load the test cards or change the settings below.
2. Under Authentication:
   - Turn on sign-ups and anonymous sign-ins, and authenticator apps (TOTP). Set the minimum password length to 12.
   - **Add the "Before User Created" hook** and choose `private.before_user_created`. Without it, anyone can register an address that is not theirs.
   - Connect an email provider, then copy the two email templates from `supabase/templates` (Magic Link and Change Email Address). Without both, guests can play but cannot save their collection to an email address.
3. Create your own account there, then run this once in the SQL editor, with your name and email:

```sql
insert into public.staff (user_id, name, role)
select id, 'Your name', 'admin' from auth.users where email = 'you@example.com';
```

4. Sign in at `/admin` and set up two-factor sign-in. Add everyone else under People.

If someone loses their phone, delete their factor in Supabase. They set up a new one at the next sign-in.

## Host the app

The site runs on Vercel, connected to this repository. Every push to the production branch builds and publishes it. It needs two environment variables, set in Vercel before the build: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_` key, never a secret one). After changing them, deploy again: they are built into the pages.

`/api/health` says whether the app is up and can reach its database. Then set the site's address as the Site URL in Supabase, under Authentication, URL Configuration.

The app runs in Frankfurt (`vercel.json`), next to its database.

**Turn on the captcha,** in this order, so that nobody is locked out in between:

1. In a free Cloudflare account, under Turnstile, add a widget in "Managed" mode for the site's address. It gives a site key and a secret key.
2. In Vercel, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to the site key, and deploy again.
3. In Supabase, under Authentication, Attack Protection, turn on captcha protection, choose Turnstile and paste the secret key.

Then open a first pack in a private window. To turn it off, go back in the opposite order.

**Before a public launch:** fill in `OPERATOR` in `lib/site.ts`, have the texts in `content/pages` checked and remove their draft notice, then set `SITE_INDEXED=true` in Vercel to let search engines in. `SITE_URL` is needed only if the site has its own domain and Vercel does not know it as the main one.

**Unchecked cards on the test site.** `pnpm --silent seed:add japan nigeria > new-cards.sql` writes a script that adds just those cards. Publish the app first, so their pictures exist, then run the script once in the Supabase SQL editor. It adds everything or nothing, and refuses to run twice. Remove unchecked cards before a public launch.

## Other material

**Prototype:** open `prototype/index.html` in a browser. It needs no build step.

**Pack economy model:** `python3 docs/models/pack_economy.py`

Worldful is independent. It shares no code, accounts, data or infrastructure with any other product.
