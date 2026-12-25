# Analytics

## The number that matters

**Weekly Meaningful Collectors:** people who, within a calendar week, (1) gain at least one card, (2) explore a card or answer a question, and (3) do one more deliberate thing, such as swapping, following a connection, or starting an album.

Opening packs alone never counts. If packs rise while this stays flat, the product is drifting into a slot machine.

## Two sources of truth

- **The database** answers anything about cards, packs, answers and albums. It is exact.
- **PostHog** answers how people move through screens. It is approximate, because some people decline analytics.

Never compare a number from one with a number from the other.

## Events

Names are `object_verb` in the past tense. "Server" events are sent after the transaction commits.

| Event | Sent by | Properties |
|---|---|---|
| `album_viewed` | browser | album, signed_in |
| `album_started` | server | album |
| `card_viewed` | browser | card, owned, came_from |
| `connection_followed` | browser | from_card, to_card |
| `pack_opened` | server | pack_type, album, new_cards, duplicates |
| `card_collected` | server | card, rarity, is_new, via (pack or swap) |
| `duplicates_swapped` | server | card, rarity, spent |
| `question_answered` | server | question, correct, attempt |
| `card_mastered` | server | card |
| `learning_pack_earned` | server | |
| `album_completed` | server | album, days_taken |
| `achievement_unlocked` | server | achievement |
| `user_registered` | server | method, was_guest |
| `card_reported` | server | card |

Changed from the brief: `pack_completed`, `quiz_started`, `quiz_completed` and `onboarding_completed` are gone, because packs resolve in one step, questions stand alone, and onboarding is the first pack. Trade, friend and challenge events arrive with those features.

Every event also carries locale, device type and app version. Never an email, username or free text.

## Reports for the beta

1. **First session:** visit, pack opened, card explored, question answered, signed up. With time to first card.
2. **Return:** days 1, 7 and 30, by week joined and first album chosen.
3. **Learning:** share of new cards that are explored within a day. This is the health check on the whole idea.
4. **Pacing:** actual days to finish an album, set against the model's 29 and 15.
5. **Content:** cards most explored, least explored, most reported, and questions almost everyone gets right or wrong.

With 100–300 testers, differences of a few percentage points are noise. Treat splits as prompts for interviews, not as results.

## Consent

Analytics start only after consent where it is required, and the product works fully without it.
