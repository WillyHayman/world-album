# Worldful

Collect the world. A collectible knowledge platform: open packs, fill albums, learn as you go.

**Status:** visitors can browse albums and cards and search (Slice 1), using ten draft cards. Nothing is live. Slice 2 is the editors' tool.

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
| `pnpm supabase:start`, then `pnpm supabase:env` | Local Supabase with the ten cards, and the app pointed at it |
| `pnpm seed:build`, then `pnpm db:reset` | Load changed cards from `content/` |
| `pnpm db:types` | Regenerate database types after a migration |

If Supabase images will not download, set `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`.
To preview the mirrored test language at `/ar-XB`, set `ENABLE_PSEUDO_LOCALE=true`.

## Other material

**Prototype:** open `prototype/index.html` in a browser. It needs no build step.

**Pack economy model:** `python3 docs/models/pack_economy.py`

Worldful is independent. It shares no code, accounts, data or infrastructure with any other product.
