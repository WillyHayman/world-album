# Security and privacy

## What could go wrong

| Threat | Defence |
|---|---|
| Player gives themselves cards or XP | No direct writes. Database functions only, with row security behind them |
| Player replays or races a pack request | One-time grants, row locks, stored result returned on retry |
| Player reads quiz answers | Answers sit in a schema the API does not expose. Options are always in alphabetical order. A browser test reads everything the page receives. The facts on the page do hold the answer: that is the point |
| Player predicts draws | Server-side cryptographic randomness |
| Bots farm guest accounts | Supabase's limits per address, 240 calls a minute for each player, a captcha that is ready to turn on, and no trading in the MVP, so farmed cards have no outlet |
| Someone registers an address that is not theirs, then waits for it to be given access | The public can only create guests. An address joins an account only after a code sent to it. Staff access needs a confirmed address |
| Editor publishes something wrong or harmful | Second-person approval, audit log, quick archive |
| Admin account is taken over | Two-factor sign-in required for every role above player |
| Secret key leaks | Server-only variables, secret scanning in CI, documented rotation |
| Script injection through content | Plain text, never raw HTML; a content security policy (below) |

The secret key bypasses row security. The app does not have it: scheduled work and account deletion run inside the database.

**Content policy.** Scripts may come only from our own site and, when it is on, the captcha. In the editors' tool every script also needs a one-time mark, so an injected one cannot run. Public pages are cached for everyone and cannot carry such a mark, so there an injected inline script would not be stopped by the policy alone. What protects them is that all content is shown as plain text, and that the session cookie is closed to scripts.

## Personal data

| Data | Purpose | Kept |
|---|---|---|
| Email | Sign-in | Until the account is deleted |
| Age confirmation (yes and date, not birth date) | Eligibility | Until the account is deleted |
| Collection and answers | The game | Until the account is deleted; guests 30 days |
| Reports of mistakes | Correcting cards | The text stays; the link to the person goes with the account |
| Page counts and daily totals, about nobody in particular | Improving the product | Kept |

No advertising trackers. No sale of data. No free-text bio in the MVP, which removes a moderation burden.

**A known trade-off:** the sign-in form says when an address has no account, and keeping a collection says when it already has one. It saves people from waiting for a code that never comes, but it lets someone check whether an address is registered. Supabase's rate limits slow down checking many. Decide before beta whether that is acceptable.

## Obligations to confirm with counsel

- **GDPR** if anyone in the EU can join: lawful basis, processor agreements, access, export, deletion, consent for non-essential analytics.
- **Israel's Privacy Protection Law,** as amended by Amendment 13, in force since 14 August 2025. Ask specifically whether a privacy protection officer or database notification is required. Published summaries disagree on the thresholds.
- **Age 16:** is self-declaration enough for a product without payments or messaging?
- **Digital Fairness Act proposal:** track it. Our rule is no paid random rewards at all, for any age.

Sources: [Library of Congress on Amendment 13](https://www.loc.gov/item/global-legal-monitor/2025-11-17/israel-amendment-to-privacy-protection-law-goes-into-effect/), [IAPP](https://iapp.org/news/a/israel-marks-a-new-era-in-privacy-law-amendment-13-ushers-in-sweeping-reform). This document is not legal advice.

## Fair play by design

- Odds are published beside every pack.
- Missing a day costs nothing. No streaks to lose, no countdowns, no invented scarcity.
- Reminders are off until someone turns them on.

## Accessibility

WCAG 2.2 AA. Every card is readable without its image. Rarity is written, not only coloured. Pack opening works by keyboard and respects reduced motion.

## Before beta

- [x] All database tests in [DATABASE.md](DATABASE.md) pass in CI
- [x] Every table has row security, checked by an automated test
- [x] The "Before User Created" hook is on in the hosted project, tried by registering directly
- [x] Limits on every game action, on reports, and Supabase's own on sign-in
- [ ] Captcha turned on. Built, waiting for a Cloudflare account ([README](../README.md))
- [x] Two-factor enforced for staff, by the database on every request
- [ ] Backup restored once, successfully, as a rehearsal
- [x] Export and deletion tested end to end, and a test that fails if a new table forgets deletion
- [x] Correction route: "Report a mistake" on every card, answered in the editors' tool
- [ ] Privacy policy, terms and takedown address. Drafts are up; the operator's name and address are missing (`lib/site.ts`), and a lawyer has to check them
- [ ] Independent review of the pack, swap and answer functions
