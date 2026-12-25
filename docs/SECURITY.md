# Security and privacy

## What could go wrong

| Threat | Defence |
|---|---|
| Player gives themselves cards or XP | No direct writes. Database functions only, with row security behind them |
| Player replays or races a pack request | One-time grants, row locks, stored result returned on retry |
| Player reads quiz answers | Answers sit in a schema the API does not expose. Options are always in alphabetical order. A browser test reads everything the page receives. The facts on the page do hold the answer: that is the point |
| Player predicts draws | Server-side cryptographic randomness |
| Bots farm guest accounts | Captcha, rate limits, no trading in the MVP, so farmed cards have no outlet |
| Someone registers an address that is not theirs, then waits for it to be given access | The public can only create guests. An address joins an account only after a code sent to it. Staff access needs a confirmed address |
| Editor publishes something wrong or harmful | Second-person approval, audit log, quick archive |
| Admin account is taken over | Two-factor sign-in required for every role above player |
| Secret key leaks | Server-only variables, secret scanning in CI, documented rotation |
| Script injection through content | Plain text or a small Markdown subset, never raw HTML; strict content security policy |

The secret key bypasses row security. It is used only for scheduled work and account deletion, never for anything a player triggers during play.

## Personal data

| Data | Purpose | Kept |
|---|---|---|
| Email | Sign-in | Until the account is deleted |
| Username, avatar choice | Profile | Until the account is deleted |
| Age confirmation (yes and date, not birth date) | Eligibility | Until the account is deleted |
| Collection and answers | The game | Until the account is deleted; guests 30 days |
| Product analytics, no name or email | Improving the product | 12 months |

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

- [ ] All database tests in [DATABASE.md](DATABASE.md) pass in CI
- [x] Every table has row security, checked by an automated test
- [ ] The "Before User Created" hook is on in the hosted project, tried by registering directly
- [ ] Captcha and rate limits live on sign-up, guest creation, packs and answers
- [x] Two-factor enforced for staff, by the database on every request
- [ ] Backup restored once, successfully, as a rehearsal
- [ ] Export and deletion tested end to end
- [ ] Privacy policy, terms, takedown address and correction route published
- [ ] Independent review of the pack, swap and answer functions
