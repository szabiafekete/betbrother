# BetBrother Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A password-protected Hungarian web app on Vercel that shows the NBA slate with Tippmix margins and fair odds next to an own rating model's probabilities, prices typed-in handicap/total lines, and tracks bets per strategy.

**Architecture:** Next.js App Router with server components and route handlers. All PropLine calls go through one server module with a database-backed cache and quota guard. Pure math and analysis live in `lib/` with unit tests; pages only render what `lib/` returns.

**Tech Stack:** Next.js (latest, App Router), TypeScript (strict), Drizzle ORM + `@neondatabase/serverless`, `jose` for the session cookie, Vitest, Vercel (cron in `vercel.json`).

**Spec:** `docs/superpowers/specs/2026-12-05-nba-odds-calculator-design.md`

## Global Constraints

- The user approves every task before it starts. Before each task: list the files it adds/changes, wait for OK. After each task: commit, push to `claude/blissful-archimedes-ahm2sh`, report.
- All UI text in Hungarian. Copy goes through the `no-ai-slop` skill; layout and styling through the `impeccable` skill; charts follow the `dataviz` skill.
- Odds shown and entered only as European decimal odds, two decimals, Hungarian decimal comma: `1,85`. American prices never reach the UI.
- Money in HUF (`Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 })`), times in `Europe/Budapest`.
- PropLine: base `https://api.prop-line.com`, header `X-API-Key`, sport `basketball_nba`, books `tippmix` only (user decision), markets `h2h,spreads,totals`. First scores call ever uses `days_from=30`, then `days_from=3`.
- Quota: odds cache 10 min, scores cache 6 h, manual refresh at most every 2 min, hard stop at 900 own calls since 00:00 UTC or `X-Daily-Remaining` < 100.
- Secrets only from env: `PROPLINE_API_KEY`, `DATABASE_URL`, `APP_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`. Never committed, never sent to the browser.
- Settings defaults: devig `proportional`, EV threshold 3%, Kelly fraction 0.25, max stake 2%, flat stake 1%, spread σ 12, totals σ 19, home +2, back-to-back −2, rating shrink 5 games.
- Strategy tags: `value`, `kelly`, `flat`, `handicap`, `totals`, `rest`, `manual`.
- EV and stakes always use the model probability; Tippmix no-vig probability is display only.
- Every PropLine request made during development needs the user's OK first and is counted in the task report.

## Review Focus

1. Odds typed as `1,85`, `1.85` or `185`: the first two parse to 1.85, `185` and anything below 1.01 are rejected with a Hungarian error. Test in Task 1.
2. A game where Tippmix has no price, or a team with no finished games yet: the game still appears; missing Tippmix odds show "nincs Tippmix ár", a team without results gets rating 0 and the row says "kevés adat". No crash. Tests in Tasks 5 and 6.
3. API returns 429, 5xx, or a network error: the app shows the last cached data with its time and does not retry in a loop. Test in Task 3.
4. A game postponed or never marked completed: its legs stay `pending`; after 48 hours past `commence_time` the bet list marks it "lejárt, ellenőrizd" for manual settling. Test in Task 7.
5. Late games (01:00–04:00 Budapest) belong to the previous evening's slate: "Mai meccsek" shows games starting within the next 36 hours, grouped by NBA date (US Eastern calendar day). Test in Task 6.

---

### Task 1: Project scaffold and odds math

**Files:**
- Create: Next.js app at repo root (`package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx` placeholder), `vitest.config.ts`, `.env.example`, `.gitignore` (includes `.env*` except `.env.example`)
- Create: `lib/math/odds.ts`, `lib/math/stake.ts`, `lib/math/models.ts`, `lib/format.ts`
- Test: `lib/math/odds.test.ts`, `lib/math/stake.test.ts`, `lib/math/models.test.ts`, `lib/format.test.ts`

**Interfaces:**
- Produces (`lib/math/odds.ts`):
  - `americanToDecimal(a: number): number`
  - `impliedProb(d: number): number`
  - `margin(decimals: number[]): number` (`Σ1/d − 1`)
  - `devig(decimals: number[], method: 'proportional' | 'power'): number[]`
  - `expectedValue(p: number, d: number): number`
  - `accumulator(legs: { p: number; d: number }[]): { odds: number; p: number; ev: number }`
- Produces (`lib/math/stake.ts`): `kellyStake(p, d, bankroll, fraction, maxPct): number`, `flatStake(bankroll, pct): number`. Both round down to whole HUF; Kelly returns 0 when EV ≤ 0.
- Produces (`lib/math/models.ts`): `normalCdf(x: number): number`, `spreadWinProb(spread: number, sigma: number): number` (= `normalCdf(-spread / sigma)`), `overProb(line: number, mean: number, sigma: number): number`, `adjustProb(p: number, points: number, sigma: number): number` (convert p to an implied margin via inverse normal, shift by points, convert back).
- Produces (`lib/format.ts`): `formatOdds(d: number): string`, `parseOdds(input: string): number | null`, `formatHuf(n: number): string`, `formatPct(x: number): string` (`0.034 → "3,4%"`), `formatTime(iso: string): string` (Budapest, `HH:mm`).

- [ ] **Step 1: Scaffold** with `npx create-next-app@latest . --ts --app --eslint --no-tailwind --src-dir=false --import-alias "@/*"`, add `vitest`, set `"test": "vitest run"`. Run `npm run build`. Expected: build succeeds.
- [ ] **Step 2: Write failing tests**

```ts
expect(americanToDecimal(-110)).toBeCloseTo(1.9091, 4);
expect(americanToDecimal(150)).toBeCloseTo(2.5, 4);
expect(margin([1.9, 1.9])).toBeCloseTo(0.0526, 4);
expect(devig([1.9, 1.9], 'proportional')).toEqual([0.5, 0.5]);
const pw = devig([1.5, 2.6], 'power'); expect(pw[0] + pw[1]).toBeCloseTo(1, 6); expect(pw[0]).toBeGreaterThan(devig([1.5, 2.6], 'proportional')[0]);
expect(expectedValue(0.55, 1.95)).toBeCloseTo(0.0725, 4);
expect(accumulator([{ p: 0.5, d: 2.1 }, { p: 0.6, d: 1.7 }]).ev).toBeCloseTo(0.071, 3);
expect(kellyStake(0.55, 1.95, 100000, 0.25, 0.02)).toBe(1907);   // f=0.0763 → ¼ = 1907
expect(kellyStake(0.7, 2.0, 100000, 0.25, 0.02)).toBe(2000);     // capped
expect(kellyStake(0.45, 1.9, 100000, 0.25, 0.02)).toBe(0);
expect(flatStake(100000, 0.01)).toBe(1000);
expect(normalCdf(0)).toBeCloseTo(0.5, 6); expect(normalCdf(1.96)).toBeCloseTo(0.975, 3);
expect(spreadWinProb(-5.5, 12)).toBeCloseTo(0.6767, 3);
expect(overProb(225.5, 228, 19)).toBeCloseTo(0.5523, 3);
expect(adjustProb(0.5, 2, 12)).toBeCloseTo(normalCdf(2 / 12), 4);
expect(formatOdds(1.85)).toBe('1,85');
expect(parseOdds('1,85')).toBe(1.85); expect(parseOdds('1.85')).toBe(1.85);
expect(parseOdds('185')).toBeNull(); expect(parseOdds('1,00')).toBeNull(); expect(parseOdds('abc')).toBeNull();
expect(formatPct(0.034)).toBe('3,4%');
```

- [ ] **Step 3: Run** `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 4: Implement** the four modules. `normalCdf` via the Abramowitz–Stegun erf approximation; inverse normal via Acklam's algorithm; power devig by bisection on `k` in [0.5, 2] to 1e-9. `parseOdds` accepts `^\d+([.,]\d{1,3})?$`, rejects values < 1.01 or > 1000, and rejects integers ≥ 100 (American-looking).
- [ ] **Step 5: Run** `npm test && npm run build`. Expected: all PASS, build succeeds.
- [ ] **Step 6: Commit** `feat: scaffold Next.js app and odds math`.

### Task 2: Database schema and settings

**Files:**
- Create: `db/schema.ts`, `db/client.ts`, `drizzle.config.ts`, `db/migrations/*` (generated), `lib/settings.ts`
- Test: `lib/settings.test.ts`

**Interfaces:**
- Produces: Drizzle tables `apiCalls`, `events`, `oddsSnapshots`, `bets`, `betLegs`, `settings` with the columns in the spec's Data model. Enums: `market: 'h2h' | 'spreads' | 'totals'`, `betStatus: 'pending' | 'won' | 'lost' | 'push' | 'void'`, `strategy: 'value' | 'kelly' | 'flat' | 'handicap' | 'rest' | 'manual'`. Odds columns are `numeric(8,3)` stored decimal; money `integer` HUF.
- Produces: `type Settings` and `DEFAULT_SETTINGS: Settings` (values from Global Constraints, `bankroll: 100000`), `getSettings(db): Promise<Settings>` (returns defaults when the row is missing), `validateSettings(input: unknown): { ok: true; value: Settings } | { ok: false; errors: Record<string, string> }` with Hungarian error strings.
- `db/client.ts` exports `db` built from `DATABASE_URL` via `drizzle-orm/neon-http`.

- [ ] **Step 1: Write failing tests** for `validateSettings`: Kelly fraction outside (0, 1] → error on `kellyFraction`; max stake > 10% → error; σ ≤ 0 → error; `DEFAULT_SETTINGS` passes.
- [ ] **Step 2: Run** `npm test lib/settings.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** schema, client, settings. Generate migration with `npx drizzle-kit generate`.
- [ ] **Step 4: Run** `npm test && npx tsc --noEmit`. Expected: PASS, no type errors.
- [ ] **Step 5: Commit** `feat: database schema and settings`.

### Task 3: PropLine client, cache and quota guard

**Files:**
- Create: `lib/propline/client.ts`, `lib/propline/types.ts`, `lib/propline/normalize.ts`, `lib/propline/quota.ts`, `lib/propline/service.ts`, `lib/propline/__fixtures__/odds.json`, `lib/propline/__fixtures__/scores.json`
- Test: `lib/propline/normalize.test.ts`, `lib/propline/quota.test.ts`, `lib/propline/service.test.ts`

**Interfaces:**
- Consumes: `americanToDecimal` (Task 1), tables (Task 2).
- Produces:
  - `type OddsRow = { eventId: string; bookmaker: string; market: Market; outcome: string; point: number | null; priceDecimal: number }`
  - `normalizeOdds(payload: ApiEvent[]): { events: EventRow[]; odds: OddsRow[] }`
  - `changedRows(prev: OddsRow[], next: OddsRow[]): OddsRow[]` (rows whose price differs or that are new; key = eventId+bookmaker+market+outcome+point)
  - `quotaDecision(input: { callsSinceUtcMidnight: number; lastRemaining: number | null; lastCallAt: Date | null; ttlMs: number; force: boolean; now: Date }): 'use-cache' | 'call' | 'blocked'` (force still respects 2 min)
  - `getOdds({ force }): Promise<{ data: { events: EventRow[]; odds: OddsRow[] }; fetchedAt: Date; source: 'api' | 'cache'; quota: { used: number; remaining: number | null } }>`
  - `getScores(): Promise<{ fetchedAt: Date; source: 'api' | 'cache' }>` (writes scores into `events`)
  - `getQuota(): Promise<{ used: number; remaining: number | null; resetsAt: Date }>`

- [ ] **Step 1: First real API call (needs the user's OK, costs 2 requests).** With the key in a local, git-ignored `.env.local`, call the odds URL and the scores URL once with `curl`, save trimmed responses as the two fixtures. Record in the task report: does `tippmix` have `h2h`, `spreads`, `totals` for NBA; is its `h2h` 2-way or 3-way; is `pinnacle` present. If Tippmix `h2h` is 3-way, stop and tell the user before continuing.
- [ ] **Step 2: Write failing tests**
  - `normalizeOdds(fixture)` returns decimal prices (no value > 1000, none < 1.01), every row has a known market.
  - `changedRows` returns only the changed row when one price moves.
  - `quotaDecision`: fresh cache → `use-cache`; stale → `call`; 900 calls → `blocked`; remaining 99 → `blocked`; `force` 90 s after last call → `use-cache`; `force` 3 min after → `call`.
  - `service.test.ts` with a mocked `fetch` and an in-memory repo: on a 429 or 500 response `getOdds` returns `source: 'cache'` with the previous `fetchedAt`, logs the failed call, and calls `fetch` exactly once.
- [ ] **Step 3: Run** `npm test lib/propline`. Expected: FAIL.
- [ ] **Step 4: Implement.** `client.ts` sends `X-API-Key`, reads `X-Daily-Used` / `X-Daily-Remaining`, never throws on HTTP errors (returns `{ ok: false, status }`). `service.ts` takes a repo interface so tests can pass an in-memory one; the real repo uses Drizzle. Wrap the call-or-cache decision in a Postgres advisory lock (`pg_try_advisory_xact_lock`) so two page loads cannot both call.
- [ ] **Step 5: Run** `npm test`. Expected: PASS.
- [ ] **Step 6: Commit** `feat: PropLine client with cache and quota guard`.

### Task 4: Password login

**Files:**
- Create: `lib/auth.ts`, `middleware.ts`, `app/login/page.tsx`, `app/login/actions.ts`
- Test: `lib/auth.test.ts`

**Interfaces:**
- Produces: `createSession(secret: string): Promise<string>`, `verifySession(token: string, secret: string): Promise<boolean>` (HS256 via `jose`, 30-day expiry), `checkPassword(input: string, expected: string): boolean` (constant-time). Cookie name `bb_session`, `httpOnly`, `secure`, `sameSite: 'lax'`.
- Middleware allows `/login`, `/api/cron/*` (checked separately against `Authorization: Bearer ${CRON_SECRET}`), and static assets; everything else redirects to `/login` without a valid cookie.

- [ ] **Step 1: Write failing tests:** valid token verifies; token signed with another secret fails; expired token fails; `checkPassword` true/false cases.
- [ ] **Step 2: Run** `npm test lib/auth.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, login page with one password field (copy via no-ai-slop: label "Jelszó", button "Belépés", error "Hibás jelszó.").
- [ ] **Step 4: Run** `npm test && npm run build`, then `npm run dev` and check with `curl -I localhost:3000/` → 307 to `/login`. Expected: PASS and redirect.
- [ ] **Step 5: Commit** `feat: password login`.

### Task 5: Rating model

**Files:**
- Create: `lib/model/ratings.ts`, `lib/model/predict.ts`, `lib/model/rest.ts`
- Modify: `db/schema.ts` (add `modelPredictions`; strategy enum gains `handicap`, `totals`; settings gains `totalsSigma`, `ratingShrink`), `lib/settings.ts`, `lib/settings.test.ts`, `lib/propline/service.ts` (seed call), `lib/propline/service.test.ts`; regenerate `db/migrations/0000_init.sql` (nothing deployed yet)
- Test: `lib/model/ratings.test.ts`, `lib/model/predict.test.ts`, `lib/model/rest.test.ts`

**Interfaces:**
- Consumes: `EventRow` (Task 3), `normalCdf` (Task 1), `Settings` (Task 2).
- Produces:
  - `type Ratings = { mu: number; teams: Record<string, { att: number; def: number; games: number }> }`
  - `fitRatings(games: EventRow[], opts: { homePoints: number; shrink: number }): Ratings` (uses only `completed` games)
  - `isBackToBack(team: string, commence: Date, events: EventRow[]): boolean` (team has a game on the previous US-Eastern calendar day)
  - `type Prediction = { expectedMargin: number; expectedTotal: number; homeWinProb: number; lowData: boolean }` (`lowData` when either team has < 3 games)
  - `predict(event: EventRow, ratings: Ratings, events: EventRow[], s: Settings): Prediction`
  - `handicapProb(side: 'home' | 'away', line: number, p: Prediction, sigma: number): number`
  - `totalProb(side: 'over' | 'under', line: number, p: Prediction, sigma: number): number`
  - `Settings` gains `totalsSigma` (19, (0, 50]) and `ratingShrink` (5, [0, 50]).
  - Service: first scores call with no prior successful scores call uses `days_from=30`.

- [ ] **Step 1: Write failing tests**
  - Synthetic league: A beats B by 10 at home and loses by 6 away, many times → `att_A − def_B` and margins reproduce: `predict` for A at home gives `expectedMargin ≈ 10` (±0.5) with `shrink: 0`.
  - Shrink: one game, `shrink: 5` → ratings smaller in absolute value than with `shrink: 0`.
  - `mu` equals mean points per team per game.
  - A team with no games gets `att = def = 0` and `lowData: true`.
  - `homeWinProb = normalCdf(expectedMargin / 12)`.
  - Back-to-back: home team played the previous US-Eastern day → margin lower by 2 than without that game.
  - `handicapProb('home', -4.5, {expectedMargin: 5.5}, 12)` = `normalCdf(1/12)`; `handicapProb('away', 4.5, …)` = `1 −` that.
  - `totalProb('over', 221.5, {expectedTotal: 228}, 19)` = `normalCdf(6.5/19)`; under is the complement.
  - Settings: defaults include `totalsSigma: 19`, `ratingShrink: 5`; `totalsSigma: 0` → error.
  - Service: first `getScores` requests `days_from=30`; the next one after 6 h requests `days_from=3`.
- [ ] **Step 2: Run** `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Coordinate descent: update `mu`, then each `att_t = Σ residual / (n_t + shrink)`, each `def_t` likewise, until max change < 1e-6 or 500 sweeps.
- [ ] **Step 4: Run** `npm test && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: team rating model`.

### Task 6: Slate analysis

**Files:**
- Create: `lib/analysis/slate.ts`, `lib/analysis/lines.ts`
- Test: `lib/analysis/slate.test.ts`, `lib/analysis/lines.test.ts`

**Interfaces:**
- Consumes: Task 1 math, Task 3 rows, Task 5 model, `Settings`.
- Produces:
  - `type Side = { team: string; tippmixOdds: number | null; tippmixFairProb: number | null; tippmixFairOdds: number | null; modelProb: number; modelFairOdds: number; ev: number | null; kellyStake: number; flatStake: number; flags: ('value' | 'b2b' | 'low-data')[] }`
  - `type MatchRow = { event: EventRow; nbaDate: string; tippmixMargin: number | null; prediction: Prediction; home: Side; away: Side; bestEv: number | null }`
  - `buildSlate(events: EventRow[], odds: OddsRow[], ratings: Ratings, settings: Settings, now: Date): MatchRow[]` — games with `commence_time` in [now, now+36 h], `nbaDate` = US-Eastern date.
  - `sortForView(rows: MatchRow[], view: 'tippmix' | 'model'): MatchRow[]` — tippmix: margin ascending, nulls last; model: `bestEv` descending, nulls last; ties by kickoff.
  - `priceLine(input: { market: 'spreads' | 'totals'; side: 'home' | 'away' | 'over' | 'under'; line: number; odds: number }, p: Prediction, s: Settings): { prob: number; fairOdds: number; ev: number; kellyStake: number; flatStake: number }`

- [ ] **Step 1: Write failing tests**
  - Tippmix 2,48 / 1,41 → `tippmixMargin ≈ 0.112`, fair probabilities sum to 1.
  - Side with model 0.55 and Tippmix 1,95 → `ev ≈ 0.0725`, flag `value`; model 0.50 at 1,95 → no `value` flag at threshold 3%.
  - Game without Tippmix odds → `tippmixOdds: null`, `ev: null`, still listed.
  - Game at `2026-12-06T01:30:00Z` → `nbaDate` `2026-12-05`; game 40 h ahead excluded; game already started excluded.
  - `sortForView` orders both views as specified.
  - `priceLine({ market: 'spreads', side: 'home', line: -4.5, odds: 1.87 }, { expectedMargin: 5.5, … }, defaults)` → `prob = normalCdf(1/12)`, `ev = prob × 1.87 − 1`.
- [ ] **Step 2: Run** `npm test lib/analysis`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: slate analysis with Tippmix and model views`.

### Task 7: Settlement, closing odds and cron

**Files:**
- Create: `lib/bets/settle.ts`, `lib/bets/repo.ts`, `app/api/cron/daily/route.ts`, `vercel.json`
- Test: `lib/bets/settle.test.ts`

**Interfaces:**
- Consumes: tables (Task 2), `getScores` (Task 3), `devig` (Task 1).
- Produces:
  - `settleLeg(leg: { market; selection; point }, event: { homeTeam; awayTeam; homeScore; awayScore }): 'won' | 'lost' | 'push'` (spreads: selection is a team, `point` its handicap; totals: selection `Over`/`Under`)
  - `settleBet(legs: { result: BetStatus; odds: number }[], stake: number): { status: BetStatus; profit: number }` — pushed legs count at 1.00; any pending → `pending`.
  - `closingLine(snapshots: (OddsRow & { fetchedAt: Date })[], commence: Date, selection: string): { odds: number; fairProb: number; minutesBefore: number } | null` — last Tippmix h2h snapshot of both sides before tip, fair via proportional devig.
  - `clv(betOdds: number, closingFairProb: number): number` (= `betOdds × closingFairProb − 1`)
  - `isOverdue(commence: Date, now: Date): boolean` (> 48 h and not completed)
  - `settlePending(db: AnyDb, now: Date): Promise<{ settled: number }>`
- `vercel.json`: `{ "crons": [{ "path": "/api/cron/daily", "schedule": "0 9 * * *" }] }`. Route checks `Authorization: Bearer ${CRON_SECRET}`, calls `getScores` then `settlePending`.

- [ ] **Step 1: Write failing tests:** home −5.5 at 110–100 → won; at 105–100 → lost; Over 210 at 105–105 → push; accumulator with one push → odds of the other legs; one lost leg → `lost`, profit = −stake; pending leg → `pending`; `closingLine` picks the last pair before tip and reports minutes; snapshot after tip ignored; typed-in leg with no snapshots → `null`; `isOverdue` at 49 h → true. A PGlite test for `settlePending` settles a won single and leaves a game without score pending.
- [ ] **Step 2: Run** `npm test lib/bets`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: bet settlement, closing odds and daily cron`.

### Task 8: Design system and "Mai meccsek" page

**Files:**
- Create: `app/globals.css` (tokens), `app/(app)/layout.tsx` (nav: Mai meccsek, Fogadásaim, Statisztika, Stratégiák, Beállítások; "Mai API-kérések: N / 1000"), `app/(app)/page.tsx`, `components/SlateTable.tsx`, `components/LineForm.tsx`, `components/BetForm.tsx`, `components/AccaBuilder.tsx`, `app/(app)/actions.ts`, `lib/model/store.ts`
- Test: `lib/bets/validate.test.ts`, `lib/bets/validate.ts`

**Interfaces:**
- Consumes: `getOdds`, `getScores`, `getQuota` (Task 3), `fitRatings`/`predict` (Task 5), `buildSlate`/`sortForView`/`priceLine` (Task 6), `getSettings` (Task 2), formatters (Task 1).
- Produces: server actions `createBet(input)` → `{ ok: true; id } | { ok: false; errors }`, `refreshOdds()`; `validateBet(input: unknown)`: stake ≥ 100 HUF, odds via `parseOdds`, 1–20 legs, no two legs on the same event and market, handicap/total line a multiple of 0.5; `savePredictions(db, rows: MatchRow[], now)` upserts `model_predictions` for games not yet started.

- [ ] **Step 1: Run the impeccable skill** to set the visual direction and tokens for a dense, data-first tool UI; show the user a screenshot of the empty layout for approval before building the table.
- [ ] **Step 2: Write failing tests** for `validateBet` (stake 50 → "Legalább 100 Ft."; odds `185` → error; two legs same event+market → error; line 4,3 → error; valid single passes).
- [ ] **Step 3: Run** `npm test lib/bets/validate.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** the page: view switch (Tippmix / Modell), table per Task 6 view, "csak value" filter, "Frissítés" with cooldown, stale notice "Utolsó frissítés: HH:mm", quota notice when blocked. Row expands to Tippmix line movement and `LineForm` (piac, oldal, vonal, Tippmix szorzó → esély, EV, tét, "Fogadás rögzítése"). `BetForm` prefilled, odds editable. `AccaBuilder` shows combined odds and model EV with a warning when EV < 0.
- [ ] **Step 5: Run** `npm test && npm run build`, screenshot `/` with fixture data via Playwright. Expected: PASS; odds shown with decimal commas.
- [ ] **Step 6: Run the no-ai-slop skill** on all UI strings on this page; apply edits.
- [ ] **Step 7: Commit** `feat: slate page with model view, line pricing and bet logging`.

### Task 9: "Fogadásaim" and "Statisztika"

**Files:**
- Create: `app/(app)/fogadasok/page.tsx`, `app/(app)/statisztika/page.tsx`, `components/BankrollChart.tsx`, `components/CalibrationChart.tsx`, `lib/bets/stats.ts`, `lib/model/calibration.ts`
- Test: `lib/bets/stats.test.ts`, `lib/model/calibration.test.ts`

**Interfaces:**
- Produces: `strategyStats(bets: BetWithLegs[]): Record<Strategy, { count; staked; profit; roi; hitRate; expectedHitRate; avgClv: number | null }>`, `bankrollSeries(bets, start: number): { date: string; bankroll: number }[]`, `calibration(rows: { prob: number; won: boolean }[]): { buckets: { from: number; to: number; predicted: number; actual: number; n: number }[]; brier: number }`. Server actions `settleManually(id, status)`, `deleteBet(id)`.

- [ ] **Step 1: Write failing tests:** two bets (won 1000 @2,00, lost 1000) → profit 0, ROI 0, hit rate 0.5; `expectedHitRate` = mean `fair_prob_at_bet`; void bets excluded from ROI; `bankrollSeries` ordered by `settled_at`; calibration of `[0.7 won, 0.7 lost, 0.2 lost]` → bucket 0.7–0.8 actual 0.5, n 2; Brier = mean squared error.
- [ ] **Step 2: Run** `npm test lib/bets lib/model/calibration.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** stats and pages. Bet list: open first, overdue marked "lejárt, ellenőrizd", manual settle/delete with confirm. Charts per the dataviz skill.
- [ ] **Step 4: Run** `npm test && npm run build`, screenshot both pages. Expected: PASS.
- [ ] **Step 5: Run no-ai-slop** on the copy; commit `feat: bet list, per-strategy stats and model check`.

### Task 10: "Stratégiák" and "Beállítások"

**Files:**
- Create: `app/(app)/strategiak/page.tsx`, `content/strategiak.ts`, `app/(app)/beallitasok/page.tsx`, `app/(app)/beallitasok/actions.ts`

**Interfaces:**
- Consumes: `validateSettings`, `getSettings` (Task 2).
- `content/strategiak.ts` exports one entry per strategy tag plus `margin`, `model`, `clv`, `acca`: `{ id; title; whatItDoes; whenToUse; params: { name; default; suggestion }[] }`, Hungarian, edited with no-ai-slop. Each entry states plainly that value is a long-run edge, not a sure win, and the model entry says it is rough until it has many results.

- [ ] **Step 1: Write** the content, run no-ai-slop, show the text to the user for approval.
- [ ] **Step 2: Implement** both pages; settings form shows field errors from `validateSettings`.
- [ ] **Step 3: Run** `npm test && npm run build`, screenshot both pages. Expected: PASS.
- [ ] **Step 4: Commit** `feat: strategy guide and settings`.

### Task 11: Deploy readiness

**Files:**
- Modify: `README.md` (Hungarian deploy guide: import repo in Vercel, add Neon from Marketplace, set env vars, run `npm run db:migrate`)

- [ ] **Step 1: Run** the impeccable audit on all pages and fix what it finds (contrast, 375 px width, keyboard focus).
- [ ] **Step 2: Run** `npm test && npm run build && npx tsc --noEmit`. Expected: all pass.
- [ ] **Step 3: Check** `git grep -n "<first 8 characters of the API key>"` and `git ls-files | grep -E '^\.env'` (only `.env.example`). Expected: no key.
- [ ] **Step 4: Commit** `docs: deploy guide`, push, give the user the Vercel steps.
