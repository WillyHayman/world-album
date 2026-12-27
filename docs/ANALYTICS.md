# Analytics

## The number that matters

**Weekly Meaningful Collectors:** people who, within seven days, (1) opened a pack or swapped, (2) read a card they own or answered a question, and (3) did one more deliberate thing: swapped, started another album, or looked at a card they did not have.

Opening packs alone never counts. If packs rise while this stays flat, the product is drifting into a slot machine.

## One source of truth

Everything is counted in our own database. There is no analytics company, no tracking cookie and no consent banner to click away. Decided in December 2026, in place of PostHog and Sentry.

| What | Where it comes from |
|---|---|
| Players, packs, reading, answers, swaps, returns | The game's own records. `private.numbers_for(day)` reads them |
| Pages opened, and visits | `page_views`: one row for each page and day, holding only a count. Nothing about who |

**What we gave up:** we cannot see how one visitor moves through the site, or what device they use. Watching five people play answers that better at this size.

Every night, after midnight UTC, the finished day is written to `daily_numbers`, because guests who stop playing are deleted after 30 days. Missed nights are caught up. A person who deletes their account stays in the totals of earlier days, as a number only.

## The numbers page

Editors read it at `/admin/numbers`:

1. **Weekly Meaningful Collectors,** against the week before.
2. **First day:** visits, joined, read a card, answered right, kept the collection with an email address.
3. **Coming back:** the share who returned on exactly day 1, 7 and 30, for four weeks of new players.
4. **Playing** and **day by day.**
5. **Cards:** how often each was opened, read, mastered and answered wrong, and its open reports. A card with many wrong answers may have an unclear question.

Good to know:
- "Came back" means the app was opened, because that is when the day's pack is handed out.
- "Joined" means the first pack was handed out. Visitors who only read are in "visits".
- A visit starts when somebody arrives from another site or types the address. Bots that run scripts are counted too, so trust the player numbers more.
- Staff are left out of the player numbers, but not out of visits and pages.
- With 100 to 300 testers, differences of a few percentage points are noise. Treat them as prompts for interviews, not as results.

Not counted yet: time to first card (watch it in the five-person test), and days to finish an album (`album_completions` has it when somebody does).

## Errors

Errors on the server and in browsers go to Vercel's logs. A browser sends only the error and the page's path, three times at most (`instrumentation-client.ts`, `/api/problem`). Vercel's free plan keeps logs for a short time only, so look after every release. If that stops being enough, Sentry is the next step.
