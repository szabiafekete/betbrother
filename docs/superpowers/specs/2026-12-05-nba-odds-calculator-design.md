# BetBrother: NBA odds calculator and bet tracker (design)

Date: 2026-12-05
Status: approved by the user on 2026-12-05; revised after the first API check (Tippmix only, own rating model), approved 2026-12-05

## Why

The user bets on NBA games at Tippmix and wants to know, before betting, which games carry real value, how much to stake, and later which strategies actually made money. Today there is no tool: odds are compared by eye and bets are not tracked.

Success: each day the user opens one page, sees the NBA slate ranked by value, logs the bets they place, and after a few weeks can see per strategy whether it beats the closing line and makes a profit.

## Goals

- Show today's and upcoming NBA games in two views side by side:
  - Tippmix view: Tippmix winner odds, Tippmix margin, Tippmix fair odds (margin removed). Ranked by margin.
  - Model view: our rating model's win probability and fair odds, EV against the Tippmix odds, suggested stake. Ranked by EV.
- Price Tippmix handicap and total-points lines that the user types in (line + odds), with the model's probability, EV and stake.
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
- Sport key `basketball_nba`, bookmaker key `tippmix` only (the user's decision: no other bookmakers).
- Verified on 2026-12-05 (2 requests): Tippmix NBA = `h2h` only, 2-way including overtime, no `spreads`/`totals`; margin about 11%. Scores return `status` `final`/`upcoming` with scores for finals, the last `days_from` days of results plus about 3 weeks of schedule; event ids match the odds feed. `days_from` max is 30.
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

- One odds call: `GET /v1/sports/basketball_nba/odds?markets=h2h,spreads,totals&bookmakers=tippmix` (spreads/totals kept in the request in case Tippmix starts offering them; they cost nothing).
- One scores call: `GET /v1/sports/basketball_nba/scores?days_from=3`. The very first scores call (no successful scores call logged yet) uses `days_from=30` to seed the rating model.
- Every call is logged in `api_calls` with time, endpoint, status and the `X-Daily-Used` / `X-Daily-Remaining` headers.
- Odds are served from the database if the last successful odds call is under 10 minutes old; scores if under 6 hours old. A manual "Frissítés" button forces a refresh but still respects a 2-minute minimum.
- Hard stop: no call if `X-Daily-Remaining` from the latest call is below 100, or if the app's own count of calls since 00:00 UTC is 900 or more. The UI then says data is cached and when the quota resets.
- The header shows "Mai API-kérések: N / 1000".
- Expected use: under 150 odds calls + about 4 score calls a day.

### Fair probabilities: two sources

- **Tippmix fair:** Tippmix's own prices with the margin removed. Shows what Tippmix thinks and how much margin it takes. EV against it is always about −margin, so it never drives stakes.
- **Model fair:** the rating model below. EV, Kelly stake and value flags use the model probability.

### Rating model

Built only from final scores stored in `events`.

- Each team has an attack rating `att` and a defence rating `def` (points above/below league average). League average points per team `μ` comes from the data.
- Expected points: home = `μ + home/2 + att_home − def_away`, away = `μ − home/2 + att_away − def_home`, where `home` is the home-court setting (default 2).
- Fit: ridge least squares by coordinate descent; each rating is shrunk toward 0 as if the team had `shrink` extra average games (default 5). Converge to 1e-6 or 500 sweeps.
- Expected margin `M` = home points − away points, then rest adjustment: a team on the second night of a back-to-back gets `b2b` points (default −2) added to its side.
- Expected total `T` = home points + away points.
- Win chance home = `Φ(M / σ_spread)`, σ_spread default 12.
- Handicap: home line `h` (e.g. −4.5) covers with `Φ((M + h) / σ_spread)`; away line `a` covers with `Φ((a − M) / σ_spread)`.
- Total: over `L` = `Φ((T − L) / σ_total)`, σ_total default 19; under = 1 − over.
- Model predictions are stored per event (`model_predictions`) each time the slate is computed before tip-off, so the model can be checked against results later.

### Data model

- `api_calls`: id, called_at, endpoint, http_status, daily_used, daily_remaining, error.
- `events`: id (PropLine id), home_team, away_team, commence_time, completed, home_score, away_score, updated_at.
- `odds_snapshots`: id, event_id, fetched_at, bookmaker, market (`h2h` / `spreads` / `totals`), outcome name, point (nullable), price_decimal. One row per outcome per fetch, only written when a price changed since the previous snapshot for that outcome. This is also our own line-movement history.
- `bets`: id, created_at, stake, total_odds, strategy, note, status (`pending` / `won` / `lost` / `push` / `void`), profit, settled_at.
- `bet_legs`: id, bet_id, event_id, market, selection, point, odds_decimal, fair_prob_at_bet, ev_at_bet, closing_odds_decimal, closing_fair_prob, clv, result.
- `model_predictions`: event_id (pk), computed_at, home_win_prob, expected_margin, expected_total. Overwritten until tip-off, then frozen.
- `settings`: single row: starting bankroll (HUF), devig method, EV threshold, Kelly fraction, max stake %, flat stake %, spread σ, totals σ, home-court points, back-to-back points, rating shrink (pseudo-games).

### Settlement

Triggered by the daily Vercel cron and on page load (subject to the 6-hour scores cache). For each pending leg whose event has `completed = true`: moneyline by final score, handicap and total by `point` with push on exact equality. A bet is won if every leg won (pushed legs drop out at odds 1.00), lost if any leg lost. Tippmix NBA winner bets include overtime, which matches the final score.

Closing odds: when settling, the last Tippmix `odds_snapshots` row before `commence_time` becomes the closing price for each leg, and the closing fair probability is Tippmix's no-vig probability at that moment. CLV = bet odds × closing fair probability − 1. Typed-in handicap/total legs have no snapshots, so their CLV stays empty. Since the snapshot is only refreshed when someone opens the app, closing odds can be stale; the UI shows how many minutes before tip-off the last snapshot was taken.

## Strategies and math

All in a pure `lib/math` module with unit tests.

| Strategy | Formula | Default parameters |
|---|---|---|
| Odds conversion | American → decimal: `+A → 1 + A/100`, `−A → 1 + 100/A` | |
| Margin removal | Proportional: `p_i = (1/d_i) / Σ(1/d_j)`. Power: find `k` with `Σ (1/d_j)^k = 1`. Margin = `Σ(1/d_j) − 1` | proportional |
| Value (EV%) | `EV = p_model × d_tippmix − 1` | flag at ≥ 3% |
| Kelly stake | `f = (p×d − 1)/(d − 1)`, stake = bankroll × fraction × f, capped | ¼ Kelly, max 2% of bankroll |
| Flat stake | stake = bankroll × % | 1% |
| Rating model | See "Rating model" above | shrink 5 games |
| Handicap model | Margin ~ Normal(M, σ): cover chance for a typed-in Tippmix line | σ = 12 |
| Total points model | Total ~ Normal(T, σ): over/under chance for a typed-in Tippmix line | σ = 19 |
| Rest days / home court | Home court inside the model; back-to-back (team played the previous US-Eastern day, from the schedule in the scores data) shifts M | home +2, B2B −2 |
| CLV | `bet odds / closing fair odds − 1` | target average ≥ 2% |
| Accumulator | `EV = Π p_i × Π d_i − 1` assuming independence; warn when negative and show how the margin compounds | |

The "strategy" on a bet is a tag the user picks (prefilled with the strategy that flagged it): Value, Kelly, Flat, Handicap, Total points, Rest days, Manual.

## Pages (UI copy in Hungarian)

- `/login`: password only.
- `/` "Mai meccsek": upcoming games with a switch between the Tippmix view (kezdés, meccs, Tippmix szorzók, árrés, Tippmix fair szorzók; sorted by margin) and the model view (kezdés, meccs, modell esély, modell fair szorzó, Tippmix szorzó, EV%, javasolt tét, várható különbség, várható összpontszám; sorted by EV). Filter: only value. Row expands to Tippmix line movement from our snapshots and a line-entry form: handicap or total points, line and Tippmix odds → model chance, EV, stake, "Fogadás rögzítése". "Fogadás rögzítése" button opens a form prefilled with odds and stake, odds editable because the price at placement may differ. Accumulator builder: pick legs, see combined odds and EV.
- `/fogadasok` "Fogadásaim": open and settled bets, manual settle/edit/delete.
- `/statisztika` "Statisztika": per strategy: bets, stake, profit, ROI, hit rate vs expected hit rate, average CLV; bankroll curve over time; model check: for finished games with a stored prediction, predicted vs actual home win rate in 10% buckets and the Brier score.
- `/strategiak` "Stratégiák": what each strategy does, when to use it, its parameters and suggested values, in plain Hungarian.
- `/beallitasok` "Beállítások": bankroll and all parameters in `settings`.

Design with the impeccable skill, copy reviewed with the no-ai-slop skill, charts per the dataviz skill.

## Workflow agreed with the user

The user approves each step before it is built. Before each step I list the files it adds or changes and wait for an OK. Work is committed on branch `claude/blissful-archimedes-ahm2sh`.

Deployment steps the user does in Vercel (the session cannot): import the GitHub repo, add a Neon database from the Vercel Marketplace (sets `DATABASE_URL`), set the other environment variables.

## Calls I made (check these)

- Model probability drives EV and stakes; Tippmix no-vig is shown alongside but never drives stakes.
- Rating model: attack/defence ridge ratings, shrink 5 games, no recency weighting at first.
- One-time `days_from=30` scores call to seed the model.
- Typed-in handicap/total bets get no CLV.
- 10-minute odds cache, 6-hour scores cache, hard stop at 900 calls or 100 remaining.
- Snapshots written only when a price changes, to keep the database small.
- Bets must belong to a game the API returned; no free-text bets on other sports.
- Odds stored as decimal; HUF only.

## Left to the builder

Component structure, chart library, styling details (through the design step), Neon/Vercel region (pick EU, Frankfurt), migration tooling details.
