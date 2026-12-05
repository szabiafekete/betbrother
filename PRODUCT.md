# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person: the owner, a Hungarian bettor who places NBA bets at Tippmix (Szerencsejáték). They use the app on phone and laptop about equally. NBA games run roughly 01:00–05:00 Budapest time, so checks happen both late in the evening and during the day.

The job: before betting, see which of the day's NBA games are priced worst and best by Tippmix, what the own rating model thinks, and how much to stake; after betting, keep a record and learn over weeks which strategies actually made money.

## Product Purpose

A private NBA odds calculator and bet tracker.

- Shows the NBA slate with Tippmix winner odds, Tippmix's margin and margin-free fair odds.
- Shows an own rating model's win, handicap and total-points chances, the value against Tippmix odds, and suggested stakes (Kelly, flat).
- Prices handicap and total lines the user types in from Tippmix.
- Logs single and accumulator bets, settles them from final scores, and reports results per strategy, closing-line value and how well the model matches reality.

Success: the owner opens one page per day, compares games in seconds, logs bets, and after a few weeks can see which strategy works.

## Positioning

Built around one bookmaker the owner actually uses (Tippmix, decimal odds, HUF) and an own model, not a generic odds comparison site. It is honest about Tippmix's ~11% margin: value bets are rare and the app says so.

## Operating Context

- Odds come from the PropLine API, Tippmix only (owner's decision), 1,000 requests/day free tier; the app caches and shows the day's request count.
- Tippmix NBA odds in the API: winner market only, pregame. Handicap and total lines are typed in by the owner.
- Bets are placed by the owner at Tippmix; the app never places bets.
- Deployed on Vercel with a Neon Postgres database, behind one password.

## Capabilities and Constraints

- All UI text Hungarian. Times in Europe/Budapest. Money in HUF (`12 500 Ft`).
- Odds only in European decimal form with a decimal comma (`1,85`), inputs included.
- Strategy labels: Value, Kelly, Flat, Handicap, Total points, Rest days, Manual.
- Terms used in the UI: árrés (margin), fair szorzó, EV / value, javasolt tét, kevés adat (low data), back-to-back, CLV.

## Brand Commitments

- Name: BetBrother (final). No logo or brand colour exists; none is required.
- Visual system (owner's decision, 5 December 2026): shadcn/ui with its plain default theme (radix base, nova preset, neutral colours, Geist font, Lucide icons), light, dark and system modes, and the dashboard-01 sidebar layout. Pages are built from shadcn components and blocks. Colour is used only for small state badges (value, back-to-back, logged, won/lost). This replaces the earlier "race-day programme" direction.

## Evidence on Hand

- Real API samples: `lib/propline/__fixtures__/odds.json`, `lib/propline/__fixtures__/scores.json`.
- No testimonials, users or performance claims exist; none may be invented.

## Product Principles

1. Honest numbers over excitement: never present a value bet as a sure win.
2. Compare at a glance: every game sits in one scannable table, sorted by what matters for the chosen view.
3. Protect the quota: the user always sees how fresh the data is and how many requests are left.
4. One person, two devices: phone and laptop both get a complete, comfortable layout.

## Accessibility & Inclusion

No specific requirement given; WCAG 2.1 AA as the working floor (contrast, keyboard use, readable numbers at phone size).
