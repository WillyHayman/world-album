# Database

Postgres on Supabase. The migrations are the exact truth; this explains the design.

**Built so far (Slices 1 and 2):** the content tables, connections, search, and the editors' side below. Not yet built: questions, `entity_categories`, `link_kinds`, everything under Players and Packs, and columns those slices need (`in_packs`, `difficulty`, `attributes`). For now each connection carries its own short note in `entity_link_translations`, because written notes read better than generated ones.

**How editing works.** Staff work on a copy of the whole card, `card_drafts.doc`. `publish_card` copies it into the content tables in one transaction and keeps it as `live_doc`. So a live card stays unchanged while someone edits it, and unpublished text never enters the tables visitors can read. Each card's question stays in `doc` until Slice 4 gives questions their own tables.

| Table | Holds |
|---|---|
| `staff` | Who may edit, as editor, reviewer or admin. Each role includes the ones before it. Replaces the planned `user_roles` |
| `card_drafts` | The working copy, its status, its version number, and everyone who changed this version |
| `source_checks` | Who confirmed that a source supports a fact, and the exact wording they checked |
| `audit_log` | Every change, with before and after. Cannot be edited or deleted |

Rules held by the database:
- Nobody may check sources for, or approve, a version they changed or imported.
- Rewording a fact cancels its source checks.
- Any edit after approval needs a new review.
- An old copy cannot overwrite a newer one.
- Approval draws a rarity from the places left in the album: 22 common, 14 uncommon, 8 rare, 4 epic, 2 legendary.
- Staff access needs a two-factor session, checked on every request.

**Preview cards.** Unchecked cards carry `is_preview`, and their pages say so. The database refuses them unless the session sets `app.allow_preview`, which only the local seed file does.

This is the plan for all tables. All tables have `created_at`; content tables also have `updated_at`.

## Content

| Table | Key columns | Notes |
|---|---|---|
| `categories` | `parent_id`, `slug`, `icon`, `position`, `status` | Two levels at most, enforced by trigger |
| `entities` | `type`, `slug`, `attributes jsonb`, `status` | Countries are entities too, so there is no separate `country_id` |
| `entity_links` | `from_id`, `to_id`, `kind` | Unique on all three. `kind` references `link_kinds`, which holds the wording for both directions |
| `entity_categories` | `entity_id`, `category_id` | |
| `cards` | `entity_id`, `edition`, `rarity`, `image_id`, `status`, `in_packs` | **Rarity is here.** Unique (`entity_id`, `edition`) |
| `albums` | `slug`, `category_id`, `difficulty`, `edition`, `status`, `released_at` | |
| `album_cards` | `album_id`, `card_id`, `number`, `required` | Unique per album on `card_id` and on `number` |
| `facts` | `entity_id`, `position`, `as_of`, `checked_at`, `status` | Belong to the entity, so every edition shares them |
| `sources`, `fact_sources` | `url`, `publisher`, `retrieved_at`, `licence` | A fact can have several sources |
| `questions` | `entity_id`, `fact_id`, `kind`, `status` | Tied to the reviewed fact behind it |
| `images` | `path`, `creator`, `source_url`, `licence`, `credit` | Licence and credit are required |

**Translations.** `entity_translations`, `card_translations`, `album_translations`, `category_translations`, `fact_translations`, `question_translations`: parent id, `locale`, and the text. Primary key (`parent_id`, `locale`). English is required to publish.

**Private answers.** `private.question_answers` holds the right option and explanation. The `private` schema is not exposed through the API.

## Players

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `user_id`, `username`, `avatar`, `locale`, `age_confirmed_at` | Username unique, case-insensitive |
| `player_stats` | `user_id`, `xp` | A cached total, written only by functions |
| `user_cards` | `user_id`, `card_id`, `quantity`, `first_acquired_at` | Primary key (`user_id`, `card_id`); `quantity > 0` |
| `card_ledger` | `user_id`, `card_id`, `delta`, `reason`, `operation_id` | Append-only. Explains every change to `user_cards` |
| `xp_ledger` | `user_id`, `amount`, `reason`, `reference_id` | Append-only. Unique on user, reason, reference: a reward cannot be paid twice |
| `card_progress` | `user_id`, `entity_id`, `discovered_at`, `explored_at`, `mastered_at` | |
| `question_attempts` | `user_id`, `question_id`, `correct`, `day` | |
| `album_completions` | `user_id`, `album_id`, `completed_at` | Primary key on both: rewarded once |
| `achievements`, `user_achievements` | `code`, `rule jsonb`, `xp` | |
| `card_reports` | `card_id`, `user_id`, `message`, `status` | |
| `audit_log` | `actor_id`, `action`, `target`, `before`, `after` | Admin changes |

Album progress is a view over `album_cards` and `user_cards`. No percentage is stored.

## Packs

| Table | Key columns | Notes |
|---|---|---|
| `pack_types` | `code`, `size`, `odds jsonb`, `active` | Odds must add up to 100 |
| `swap_prices` | `rarity`, `duplicates` | |
| `pack_grants` | `user_id`, `pack_type`, `grant_key`, `opened_at` | The right to open one pack. Unique (`user_id`, `grant_key`) |
| `pack_openings` | `grant_id`, `user_id`, `album_id`, `odds jsonb`, `opened_at` | Unique `grant_id`. Keeps the odds as they were |
| `pack_opening_cards` | `opening_id`, `position`, `card_id`, `was_new` | |

`grant_key` examples: `starter`, `daily:2027-01-15`, `learning:2027-01-15`. The unique constraint is what makes one pack a day true.

### `open_pack(grant_id, album_id)`

1. Lock the grant row. It must belong to `auth.uid()`.
2. If it is already opened, return the original result. This makes retries safe.
3. Check the album is published and has cards available in every rarity.
4. For each card: pick a rarity by weight, then a card evenly within it, using `gen_random_bytes`.
5. Write the opening, ledger and inventory. Add XP for new cards.
6. Record album completion, for every album containing the new cards.
7. Return the cards and which were new.

### `swap_duplicates(operation_id, card_id, spend[])`

`operation_id` makes retries safe. Locks the player's rows in card order to avoid deadlocks. Every spent card must keep a quantity of at least one. The total must equal the price for the wanted card's rarity, and that card must be missing.

### `answer_question(question_id, option)`

Records the attempt, returns whether it was right with the explanation, and marks mastery once. On the third different question answered correctly that day it creates the learning grant. Only a player's first correct answer to each question counts, so questions cannot be farmed.

Consequence: a player who has mastered every card they own can earn no more learning packs until they find new ones. Phase 2's repeat reviews should lift that limit.

## Access rules

Row Level Security is on for every table, with no default access.

| Data | Read | Write |
|---|---|---|
| Published content | Everyone | Editors, through the workflow |
| Unpublished content | Editors and above | Editors |
| Own cards, packs, XP, progress | The owner | Nobody directly. Functions only |
| Own profile | The owner | The owner, named columns only |
| Roles, audit log | Admins | Admins; the log is insert-only |

Functions run as `security definer` with an empty `search_path`, take the player from `auth.uid()` and never from a parameter, and are executable only by signed-in roles, guests included.

## Deleting

- Content is archived, never deleted, once anyone owns the card. Foreign keys use `restrict`.
- An archived card stays in collections and leaves packs. Albums it belongs to mark it as not required.
- Deleting an account removes the profile, collection, ledgers and attempts.

## Indexes

Beyond keys: `user_cards (card_id)`, `album_cards (card_id)`, `entity_links (to_id)`, `cards (rarity) where in_packs`, `pack_grants (user_id) where opened_at is null`, `question_attempts (user_id, day)`, and trigram indexes on names for search.

## Tests that must exist before any interface is built on this

- A player cannot insert or change their own cards, grants, XP, roles or completions.
- A player cannot read another player's rows, or any answer.
- Opening the same grant twice, in sequence and at the same moment, awards one pack.
- Two simultaneous swaps cannot spend the same duplicate.
- 100,000 draws land within half a percentage point of the published odds.
- Ledger totals equal inventory after a random sequence of operations.
- Completing an album pays once, including when one card completes two albums.
