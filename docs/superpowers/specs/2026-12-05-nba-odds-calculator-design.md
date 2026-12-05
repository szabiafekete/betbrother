# BetBrother: NBA odds calculator and bet tracker (design)

Date: 2026-12-05
Status: approved by the user on 2026-12-05

## Why

The user bets on NBA games at Tippmix and wants to know, before betting, which games carry real value, how much to stake, and later which strategies actually made money. Today there is no tool: odds are compared by eye and bets are not tracked.

Success: each day the user opens one page, sees the NBA slate ranked by value, logs the bets they place, and after a few weeks can see per strategy whether it beats the closing line and makes a profit.

## Goals

- Show today's and upcoming NBA games with Tippmix odds (moneyline, handicap, total), fair probabilities, Tippmix margin, EV% and a suggested stake, ranked so games can be compared with each other.
- Log bets (single and accumulator), settle them automatically from final scores, and report profit, ROI, hit rate and CLV per strategy.
- Explain each strategy and its parameters inside the app, with editable settings.
- Whole UI in Hungarian, times in Europe/Budapest, money in HUF.
- Odds only in European (decimal) form everywhere, inputs included: two decimals with the Hungarian decimal comma (e.g. `1,85`). The API's American prices are converted on arrival and never shown.
- Deployable to Vercel.

## Non-goals

- Live (in-play) odds. Tippmix is pregame only in the API.
- Player props. The API lists Tippmix with game lines only.
- Placing bets automatically or scraping tippmix.hu.
- Multiple users or public sign-up.
- Paid PropLine endpoints (odds history, closing lines, results grading).

## Anti-goals (would count as failure even if it works)

- Running out of the 1,000 requests/day quota, or anyone other than the user being able to trigger requests.
- The API key ending up in git or in the browser.
- Wording that presents value bets as guaranteed profit.

## Constraints

- PropLine free tier: 1,000 requests/day, reset 00:00 UTC, burst 10, 5/sec. One request = one call regardless of markets or bookmakers.
- Base URL `https://api.prop-line.com`, key in the `X-API-Key` header. Prices are American odds.
- Sport key `basketball_nba`, bookmaker key `tippmix`. To verify on the first real call: that `tippmix` returns NBA `h2h`, `spreads`, `totals`; whether its `h2h` is 2-way (incl. overtime) or 3-way (regular time); that `pinnacle` is available on the free tier.
- Vercel Hobby plan: cron jobs run at most once a day.

## Approaches considered

| Option | Trade-off | Decision |
|---|---|---|
| A. Next.js on Vercel + Neon Postgres | Bets shared across devices, server can settle bets and keep odds snapshots. Needs a one-click database setup in Vercel. | **Chosen by the user** |
| B. Next.js, browser localStorage only | No setup. Bets live in one browser, settling only while the page is open, no shared odds cache, so the quota is easier to burn. | Rejected |

Stack (my call): Next.js (App Router) + TypeScript, Drizzle ORM with the Neon serverless driver, Vitest for the math, no UI kit beyond what the design step needs.

## Architecture

### Environment variables (set in Vercel, never committed)

`PROPLINE_API_KEY`, `DATABASE_URL`, `APP_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`. A `.env.example` lists the names with empty values.

### Access control

Single password login. Middleware checks a signed, HTTP-only session cookie on every page and API route except `/login` and the cron route (which checks `CRON_SECRET`). All PropLine calls happen server-side.

### PropLine client and quota guard

- One odds call: `GET /v1/sports/basketball_nba/odds?markets=h2h,spreads,totals&bookmakers=tippmix,pinnacle`.
- One scores call: `GET /v1/sports/basketball_nba/scores?days_from=3`.
- Every call is logged in `api_calls` with time, endpoint, status and the `X-Daily-Used` / `X-Daily-Remaining` headers.
- Odds are served from the database if the last successful odds call is under 10 minutes old; scores if under 6 hours old. A manual "Frissítés" button forces a refresh but still respects a 2-minute minimum.
- Hard stop: no call if `X-Daily-Remaining` from the latest call is below 100, or if the app's own count of calls since 00:00 UTC is 900 or more. The UI then says data is cached and when the quota resets.
- The header shows "Mai API-kérések: N / 1000".
- Expected use: under 150 odds calls + about 4 score calls a day.

### Fair-odds reference

Pinnacle no-vig probabilities are the "fair" reference. If Pinnacle is missing for a market, fall back to the median no-vig probability of the other books in the response; if none, use Tippmix's own no-vig probability and mark the row "csak Tippmix" (EV is then always negative or zero and is shown greyed).

### Data model

- `api_calls`: id, called_at, endpoint, http_status, daily_used, daily_remaining, error.
- `events`: id (PropLine id), home_team, away_team, commence_time, completed, home_score, away_score, updated_at.
- `odds_snapshots`: id, event_id, fetched_at, bookmaker, market (`h2h` / `spreads` / `totals`), outcome name, point (nullable), price_decimal. One row per outcome per fetch, only written when a price changed since the previous snapshot for that outcome. This is also our own line-movement history.
- `bets`: id, created_at, stake, total_odds, strategy, note, status (`pending` / `won` / `lost` / `push` / `void`), profit, settled_at.
- `bet_legs`: id, bet_id, event_id, market, selection, point, odds_decimal, fair_prob_at_bet, ev_at_bet, closing_odds_decimal, closing_fair_prob, clv, result.
- `settings`: single row: starting bankroll (HUF), devig method, EV threshold, Kelly fraction, max stake %, flat stake %, spread σ, totals σ, home-court points, back-to-back points.

### Settlement

Triggered by the daily Vercel cron and on page load (subject to the 6-hour scores cache). For each pending leg whose event has `completed = true`: moneyline by final score, handicap and total by `point` with push on exact equality. A bet is won if every leg won (pushed legs drop out at odds 1.00), lost if any leg lost. If Tippmix `h2h` turns out to be 3-way regular time and the scores endpoint gives no regulation score, those legs stay pending and the user settles them by hand.

Closing odds: when settling, the last `odds_snapshots` row before `commence_time` becomes the closing price for each leg. CLV = bet odds / closing fair odds − 1. Since the snapshot is only refreshed when someone opens the app, closing odds can be stale; the UI shows how many minutes before tip-off the last snapshot was taken.

## Strategies and math

All in a pure `lib/math` module with unit tests.

| Strategy | Formula | Default parameters |
|---|---|---|
| Odds conversion | American → decimal: `+A → 1 + A/100`, `−A → 1 + 100/A` | |
| Margin removal | Proportional: `p_i = (1/d_i) / Σ(1/d_j)`. Power: find `k` with `Σ (1/d_j)^k = 1`. Margin = `Σ(1/d_j) − 1` | proportional |
| Value (EV%) | `EV = p_fair × d_tippmix − 1` | flag at ≥ 3% |
| Kelly stake | `f = (p×d − 1)/(d − 1)`, stake = bankroll × fraction × f, capped | ¼ Kelly, max 2% of bankroll |
| Flat stake | stake = bankroll × % | 1% |
| Handicap ↔ moneyline | Margin ~ Normal(−spread, σ): `P(win) = Φ(−spread/σ)`. Compare with Tippmix no-vig moneyline probability from the same book | σ = 12, flag gaps ≥ 3 percentage points |
| Totals model | Total ~ Normal(main line, σ) to price lines other than the main one | σ = 19 |
| Rest days / home court | Shift the expected margin by points, convert with Φ. Back-to-back detected from the score data (team played the previous calendar day) | B2B −2, home +2 (only for the model column; market prices already include home court) |
| CLV | `bet odds / closing fair odds − 1` | target average ≥ 2% |
| Accumulator | `EV = Π p_i × Π d_i − 1` assuming independence; warn when negative and show how the margin compounds | |

The "strategy" on a bet is a tag the user picks (prefilled with the strategy that flagged it): Value, Kelly, Flat, Handicap check, Rest, Manual.

## Pages (UI copy in Hungarian)

- `/login`: password only.
- `/` "Mai meccsek": table of upcoming games sorted by best EV, columns: kezdés, meccs, piac, Tippmix szorzó, fair szorzó, árrés, EV%, javasolt tét. Filters: market, only value. Row expands to all markets and line movement from our snapshots. "Fogadás rögzítése" button opens a form prefilled with odds and stake, odds editable because the price at placement may differ. Accumulator builder: pick legs, see combined odds and EV.
- `/fogadasok` "Fogadásaim": open and settled bets, manual settle/edit/delete.
- `/statisztika` "Statisztika": per strategy: bets, stake, profit, ROI, hit rate vs expected hit rate, average CLV; bankroll curve over time.
- `/strategiak` "Stratégiák": what each strategy does, when to use it, its parameters and suggested values, in plain Hungarian.
- `/beallitasok` "Beállítások": bankroll and all parameters in `settings`.

Design with the impeccable skill, copy reviewed with the no-ai-slop skill, charts per the dataviz skill.

## Workflow agreed with the user

The user approves each step before it is built. Before each step I list the files it adds or changes and wait for an OK. Work is committed on branch `claude/blissful-archimedes-ahm2sh`.

Deployment steps the user does in Vercel (the session cannot): import the GitHub repo, add a Neon database from the Vercel Marketplace (sets `DATABASE_URL`), set the other environment variables.

## Calls I made (check these)

- Pinnacle as the fair reference, with fallbacks.
- 10-minute odds cache, 6-hour scores cache, hard stop at 900 calls or 100 remaining.
- Snapshots written only when a price changes, to keep the database small.
- Bets must belong to a game the API returned; no free-text bets on other sports.
- Odds stored as decimal; HUF only.

## Left to the builder

Component structure, chart library, styling details (through the design step), Neon/Vercel region (pick EU, Frankfurt), migration tooling details.
