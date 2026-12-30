# Database

Postgres on Supabase. The migrations are the exact truth; this explains the design.

**Built so far (Slices 1 to 5):** the content tables, connections, search, the editors' side, packs, collections, swaps, album completion, questions, stages, XP and achievements. Not yet built: `entity_categories`, `link_kinds`, and the columns `difficulty` and `attributes`. For now each connection carries its own short note in `entity_link_translations`, because written notes read better than generated ones.

**How editing works.** Staff work on a copy of the whole card, `card_drafts.doc`. `publish_card` copies it into the content tables in one transaction and keeps it as `live_doc`. So a live card stays unchanged while someone edits it, and unpublished text never enters the tables visitors can read. Whenever `live_doc` changes, a trigger writes the card's question and its answer.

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
| `questions` | `entity_id` (unique), `fact_id` | One for each subject, tied to the reviewed fact behind it |
| `images` | `path`, `creator`, `source_url`, `licence`, `credit` | Licence and credit are required |

**Translations.** `entity_translations`, `card_translations`, `album_translations`, `category_translations`, `fact_translations`, `question_translations`: parent id, `locale`, and the text. Primary key (`parent_id`, `locale`). English is required to publish.

**Private answers.** `private.question_answers` holds which option is right. The `private` schema is not exposed through the API. The explanation shown after a right answer is the fact itself. Options are stored in alphabetical order, so their order gives nothing away.

## Players

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `user_id`, `username`, `avatar`, `locale`, `age_confirmed_at` | Username unique, case-insensitive |
| `user_cards` | `user_id`, `card_id`, `quantity`, `first_acquired_at` | Primary key (`user_id`, `card_id`); `quantity > 0` |
| `card_ledger` | `user_id`, `card_id`, `delta`, `reason`, `operation_id` | Append-only. Explains every change to `user_cards` |
| `xp_ledger` | `user_id`, `reason`, `reference_id`, `amount`, `operation_id` | Append-only. Key on user, reason, reference: a reward cannot be paid twice. The total is always added up from here |
| `xp_rules` | `reason`, `xp` | New card 10, explored 5, mastered 20, album 100 |
| `card_progress` | `user_id`, `entity_id`, `discovered_at`, `explored_at`, `mastered_at` | |
| `question_attempts` | `user_id`, `question_id`, `day`, `wrong`, `operation_id` | One row a day for each question. `operation_id` marks the first right answer |
| `album_completions` | `user_id`, `album_id`, `completed_at` | Primary key on both: rewarded once |
| `achievements`, `user_achievements` | `code`, `metric`, `goal` | 13 of them. Each is a number from `private.metrics` reaching its goal. They give no XP. Their wording is in `messages/` |
| `learning_progress` | `user_id`, `answers` | Right answers toward the next learning pack, 0 to 2 |
| `card_reports` | `entity_id`, `user_id`, `message`, `status`, `handled_by` | Visitors can report too, then `user_id` is empty. Ten a day for each player, a hundred for all visitors together |
| `page_views`, `daily_numbers` | `day`, a page or a metric, a count | About nobody in particular. See [ANALYTICS.md](ANALYTICS.md) |
| `audit_log` | `actor_id`, `action`, `target`, `before`, `after` | Admin changes |

Album progress is counted from `album_cards` and `user_cards`. No percentage is stored. `profiles` holds only the age confirmation so far.

## Packs

| Table | Key columns | Notes |
|---|---|---|
| `pack_types` | `code`, `size`, `active` | `starter` 5 cards, `daily` 3, `learning` 3 |
| `rarity_rules` | `rarity`, `weight`, `swap_price` | 55/25/13/6/1 and 2/3/4/6/8. Public |
| `pack_grants` | `user_id`, `pack_type`, `grant_key`, `valid_on`, `opened_at` | The right to open one pack. Unique (`user_id`, `grant_key`) |
| `pack_openings` | `grant_id`, `user_id`, `album_id`, `odds jsonb`, `opened_at` | Unique `grant_id`. Keeps the odds as they were |
| `pack_opening_cards` | `opening_id`, `position`, `card_id`, `was_new` | |
| `swaps` | `user_id`, `operation_id`, `card_id`, `spent` | One row per finished swap |

`grant_key` examples: `starter`, `daily:2027-01-15`, `learning:2027-01-15`. The unique constraint is what makes one pack a day true. A daily pack opens only on its own UTC day, so they do not pile up. A learning pack was earned, so it waits.

Every function below first locks the player for the length of the transaction. One player's requests therefore run one at a time, and different players never wait for each other. The same step refuses more than 240 calls a minute.

### `my_state()`

Hands out the starter pack and today's pack if they are due, then returns packs, cards and finished albums.

### `open_pack(grant_id, album_slug)`

1. The grant must belong to `auth.uid()`. If it is already opened, return the original result. This makes retries safe.
2. The pack must be for today, and an account (not a guest) must have confirmed its age.
3. For each card: pick a rarity by weight, then a card evenly within it, using `gen_random_bytes`.
4. Write the opening, ledger and inventory, and every album that this finishes.
5. Return the cards and which were new.

**No repeats:** a card appears once in a pack. The rarity is drawn first, by the published odds, and then a card of that rarity that is not in the pack yet. Only if the pack already holds every card of that rarity can one come again.

**Young albums:** a rarity that an album does not have yet is left out, and the others share its chance in proportion. `pack_odds()` returns these real odds, and the same code draws the cards, so what is published is always what happens.

**Finishing an album:** `albums.size` says how many cards the finished album has, normally 50. Until that many exist nobody can finish it, so an album cannot be completed with its first three cards.

### `swap_cards(operation_id, wanted, spend)`

`operation_id` makes retries safe. Every spent card must keep a quantity of at least one. The total must equal the price for the wanted card's rarity. That card must be missing and available in packs.

### `visit_card(card_slug)`

Called when the end of the facts comes into view. A card the player owns becomes explored; any other becomes discovered.

### `answer_question(question_id, answer)`

The player must own the card. A wrong answer costs nothing and the reply says only that it was wrong. The first right answer marks the card mastered, and explored if it was not. Every third one creates a learning pack, on whatever day it comes, but at most one a day. Up to two extra answers wait for the next pack. Later right answers to the same question return the same reply and earn nothing, so questions cannot be farmed and a lost reply can be asked for again.

`answer` is the text of the option, not its place, so a page that is slightly out of date cannot turn a right answer into a wrong one.

**Rewards.** Everything an action earns is stored with its `operation_id`. `open_pack`, `swap_cards`, `visit_card` and `answer_question` read it back from there, so a retry shows the same XP and achievements.

Consequence: a player who has mastered every card they own can earn no more learning packs until they find new ones. Phase 2's repeat reviews should lift that limit.

## Access rules

Row Level Security is on for every table, with no default access.

| Data | Read | Write |
|---|---|---|
| Published content | Everyone | Editors, through the workflow |
| Unpublished content | Editors and above | Editors |
| Own cards, packs, XP, progress | The owner, through `my_state()` | Nobody directly. Functions only |
| Own profile | The owner | The owner, named columns only |
| Roles, audit log | Admins | Admins; the log is insert-only |

Functions run as `security definer` with an empty `search_path`, take the player from `auth.uid()` and never from a parameter, and are executable only by signed-in roles, guests included.

## Deleting

- Content is archived, never deleted, once anyone owns the card. Foreign keys use `restrict`.
- An archived card stays in collections and leaves packs. Albums it belongs to mark it as not required.
- Guests who have not opened a pack for 30 days are deleted every night by `pg_cron`.
- `delete_me()` removes the account, and the foreign keys remove everything that is theirs. Reports stay, without a name. Staff cannot delete themselves, because published cards must keep saying who approved them.
- `my_data()` returns everything we hold about the player. A new table about players belongs in it, and on the privacy page.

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
