import type { EventRow } from "@/lib/propline/types";

export type TeamRating = { att: number; def: number; games: number };
export type Ratings = { mu: number; teams: Record<string, TeamRating> };

type Game = { home: string; away: string; hs: number; as: number };

const MAX_SWEEPS = 500;
const TOLERANCE = 1e-6;

/**
 * Attack/defence ratings from final scores by ridge least squares (coordinate descent).
 * Expected home points = mu + home/2 + att_home − def_away; away = mu − home/2 + att_away − def_home.
 * `shrink` acts like that many extra average games pulling each rating toward 0.
 */
export function fitRatings(events: EventRow[], opts: { homePoints: number; shrink: number }): Ratings {
  const games: Game[] = events
    .filter((e) => e.completed && e.homeScore !== null && e.awayScore !== null)
    .map((e) => ({ home: e.homeTeam, away: e.awayTeam, hs: e.homeScore as number, as: e.awayScore as number }));
  if (games.length === 0) return { mu: 0, teams: {} };

  const half = opts.homePoints / 2;
  const teams: Record<string, TeamRating> = {};
  for (const g of games) {
    for (const t of [g.home, g.away]) (teams[t] ??= { att: 0, def: 0, games: 0 }).games++;
  }
  const byTeam = new Map<string, Game[]>();
  for (const g of games) {
    for (const t of [g.home, g.away]) byTeam.set(t, [...(byTeam.get(t) ?? []), g]);
  }

  let mu = games.reduce((s, g) => s + g.hs + g.as, 0) / (2 * games.length);

  for (let sweep = 0; sweep < MAX_SWEEPS; sweep++) {
    let change = 0;

    // League average: what is left after ratings and home court.
    let sum = 0;
    for (const g of games) {
      sum += g.hs - (half + teams[g.home].att - teams[g.away].def);
      sum += g.as - (-half + teams[g.away].att - teams[g.home].def);
    }
    const nextMu = sum / (2 * games.length);
    change = Math.max(change, Math.abs(nextMu - mu));
    mu = nextMu;

    for (const [team, list] of byTeam) {
      // Attack: points this team scored above expectation.
      let attSum = 0;
      for (const g of list) {
        const atHome = g.home === team;
        const scored = atHome ? g.hs : g.as;
        const opp = teams[atHome ? g.away : g.home];
        attSum += scored - (mu + (atHome ? half : -half) - opp.def);
      }
      const att = attSum / (list.length + opts.shrink);
      change = Math.max(change, Math.abs(att - teams[team].att));
      teams[team].att = att;

      // Defence: points the opponent scored below expectation.
      let defSum = 0;
      for (const g of list) {
        const atHome = g.home === team;
        const conceded = atHome ? g.as : g.hs;
        const opp = teams[atHome ? g.away : g.home];
        defSum += mu + (atHome ? -half : half) + opp.att - conceded;
      }
      const def = defSum / (list.length + opts.shrink);
      change = Math.max(change, Math.abs(def - teams[team].def));
      teams[team].def = def;
    }

    if (change < TOLERANCE) break;
  }
  return { mu, teams };
}
