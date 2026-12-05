import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BankrollChart } from "@/components/BankrollChart";
import { CalibrationChart } from "@/components/CalibrationChart";
import { STRATEGY_LABELS } from "@/components/slip";
import { getDb } from "@/db/client";
import { listBets, modelCheckRows } from "@/lib/bets/manage";
import { bankrollSeries, strategyStats, type StrategyRow } from "@/lib/bets/stats";
import { formatHuf, formatPct } from "@/lib/format";
import { calibration } from "@/lib/model/calibration";
import { getSettings } from "@/lib/settings";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Statisztika · BetBrother" };

export default function StatsPage() {
  return (
    <section aria-labelledby="stats-title">
      <h1 id="stats-title" className={styles.title}>
        Statisztika
      </h1>
      <Suspense fallback={<p className={styles.muted}>Számolás…</p>}>
        <Stats />
      </Suspense>
    </section>
  );
}

const signedHuf = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatHuf(Math.abs(n))}`;
const pctOrDash = (x: number | null) => (x === null ? "–" : formatPct(x));
const label = (s: StrategyRow["strategy"]) => (s === "all" ? "Összesen" : STRATEGY_LABELS[s]);

async function Stats() {
  await connection();
  const db = await getDb();
  const [bets, settings, checkRows] = await Promise.all([listBets(db, new Date()), getSettings(db), modelCheckRows(db)]);
  const summaries = bets.map((b) => ({ ...b, legs: b.legs.map((l) => ({ fairProbAtBet: l.fairProbAtBet, clv: l.clv })) }));
  const rows = strategyStats(summaries);
  const series = bankrollSeries(summaries, settings.bankroll);
  const check = calibration(checkRows);

  return (
    <>
      <h2 className={styles.section}>Stratégiák szerint</h2>
      {bets.length === 0 ? (
        <p className={styles.muted}>Még nincs rögzített fogadás.</p>
      ) : (
        <div className={styles.scroll} tabIndex={0} role="region" aria-label="Eredmények stratégiánként">
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Stratégia</th>
                <th scope="col">Lezárt</th>
                <th scope="col">Nyitott</th>
                <th scope="col">Tét összesen</th>
                <th scope="col">Profit</th>
                <th scope="col">ROI</th>
                <th scope="col">Találat</th>
                <th scope="col">Várt találat</th>
                <th scope="col">Átlagos CLV</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.strategy} className={r.strategy === "all" ? styles.total : undefined}>
                  <th scope="row">{label(r.strategy)}</th>
                  <td>{r.settled}</td>
                  <td>{r.open}</td>
                  <td>{formatHuf(r.staked)}</td>
                  <td className={styles.strong}>{signedHuf(r.profit)}</td>
                  <td className={styles.strong}>{pctOrDash(r.roi)}</td>
                  <td>{pctOrDash(r.hitRate)}</td>
                  <td>{pctOrDash(r.expectedHitRate)}</td>
                  <td>{pctOrDash(r.avgClv)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className={styles.help}>
        A várt találat a modell esélyeinek átlaga a fogadás pillanatában. Ha a valós találat hosszú távon alatta marad, a modell túl optimista.
        A CLV azt mutatja, mennyivel volt jobb a szorzód a kezdés előtti utolsó Tippmix-árnál (árrés nélkül); tartósan pozitív CLV a legjobb jel arra, hogy egy stratégia működik.
      </p>

      <h2 className={styles.section}>Bankroll</h2>
      {series.length < 2 ? (
        <p className={styles.muted}>A grafikon az első lezárt fogadás után jelenik meg.</p>
      ) : (
        <BankrollChart points={series} start={settings.bankroll} />
      )}

      <h2 className={styles.section}>A modell ellenőrzése</h2>
      {check.n === 0 ? (
        <p className={styles.muted}>Még nincs olyan lejátszott meccs, amire a modell előre adott esélyt. Az első lezárt NBA-éjszaka után itt látod, mennyire pontos.</p>
      ) : (
        <div className={styles.check}>
          <CalibrationChart buckets={check.buckets} />
          <div>
          <dl className={styles.facts}>
            <div>
              <dt>Brier-pontszám</dt>
              <dd>{check.brier?.toFixed(3).replace(".", ",")}</dd>
            </div>
            <div>
              <dt>Meccsek</dt>
              <dd>{check.n}</dd>
            </div>
          </dl>
          <p className={styles.help}>
              A Brier-pontszám a modell átlagos hibája: 0 a tökéletes, 0,25 annyi, mintha minden meccsre 50%-ot mondana. A pontok minél közelebb esnek
              az átlóhoz, annál jobban egyezik a modell esélye a valós győzelmi aránnyal. Kevés meccsnél a pontok még sokat ugrálnak.
          </p>
          </div>
        </div>
      )}
    </>
  );
}
