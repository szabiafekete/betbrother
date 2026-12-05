"use client";

import { useMemo, useState } from "react";
import type { GameView, SideView } from "@/lib/analysis/view";
import { formatHuf, formatOdds, formatPct } from "@/lib/format";
import styles from "./SlateView.module.css";

type View = "model" | "tippmix";

const byStart = (a: GameView, b: GameView) => a.commenceIso.localeCompare(b.commenceIso);
const nullsLast = (a: number | null, b: number | null, dir: 1 | -1) =>
  a === null && b === null ? 0 : a === null ? 1 : b === null ? -1 : (a - b) * dir;

function sortGames(games: GameView[], view: View) {
  return [...games].sort(
    (a, b) => (view === "model" ? nullsLast(a.bestEv, b.bestEv, -1) : nullsLast(a.tippmixMargin, b.tippmixMargin, 1)) || byStart(a, b),
  );
}

function groupByNight(games: GameView[]) {
  const nights = [...new Set([...games].sort(byStart).map((g) => g.nbaDate))];
  return nights.map((d) => ({ date: d, label: games.find((g) => g.nbaDate === d)!.night, games: games.filter((g) => g.nbaDate === d) }));
}

export function SlateView({ games, evThreshold, sample }: { games: GameView[]; evThreshold: number; sample: boolean }) {
  const [view, setView] = useState<View>("model");
  const [onlyValue, setOnlyValue] = useState(false);

  const groups = useMemo(() => {
    const shown = onlyValue ? games.filter((g) => g.sides.some((s) => s.flags.includes("value"))) : games;
    return groupByNight(sortGames(shown, view));
  }, [games, onlyValue, view]);

  return (
    <section aria-labelledby="slate-title">
      <div className={styles.toolbar}>
        <h1 id="slate-title" className={styles.title}>
          Mai meccsek
        </h1>
        <div role="tablist" aria-label="Nézet" className={styles.tabs}>
          {(["model", "tippmix"] as const).map((v) => (
            <button key={v} role="tab" type="button" aria-selected={view === v} onClick={() => setView(v)}>
              {v === "model" ? "Modell" : "Tippmix"}
            </button>
          ))}
        </div>
        <label className={styles.filter}>
          <input type="checkbox" checked={onlyValue} onChange={(e) => setOnlyValue(e.target.checked)} />
          Csak value
        </label>
        <button type="button" className={styles.refresh}>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
            <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Frissítés
        </button>
        {sample && <span className={styles.sample}>Mintaadatok</span>}
      </div>

      {groups.length === 0 && (
        <p className={styles.empty}>
          {onlyValue ? "Most egyik meccsen sincs value a beállított küszöb felett." : "A következő 36 órában nincs NBA-meccs."}
        </p>
      )}

      {groups.map((group) => (
        <div key={group.date} className={styles.night}>
          <h2 className={styles.nightTitle}>{group.label}</h2>
          <table className={styles.table} data-view={view}>
            <caption className="visually-hidden">
              {group.label}, {view === "model" ? "modell nézet" : "Tippmix nézet"}
            </caption>
            <thead>
              <tr>
                <th scope="col">Kezdés</th>
                <th scope="col">Csapat</th>
                {view === "model" ? (
                  <>
                    <th scope="col" className={styles.num}>Modell esély</th>
                    <th scope="col" className={styles.num}>Fair</th>
                    <th scope="col" className={styles.num}>Tippmix</th>
                    <th scope="col" className={styles.num}>Value</th>
                    <th scope="col" className={styles.num}>Javasolt tét</th>
                  </>
                ) : (
                  <>
                    <th scope="col" className={styles.num}>Tippmix</th>
                    <th scope="col" className={styles.num}>Fair esély</th>
                    <th scope="col" className={styles.num}>Fair szorzó</th>
                    <th scope="col" className={styles.num}>Árrés</th>
                  </>
                )}
                <th scope="col">
                  <span className="visually-hidden">Művelet</span>
                </th>
              </tr>
            </thead>
            {group.games.map((g) => (
              <tbody key={g.id} className={styles.game}>
                {g.sides.map((s, i) => (
                  <tr key={s.team} className={i === 0 ? styles.homeRow : styles.awayRow}>
                    {i === 0 && (
                      <th scope="rowgroup" rowSpan={2} className={styles.start}>
                        <span className={styles.time}>{g.time}</span>
                        {g.lowData && <span className={styles.lowData}>kevés adat</span>}
                      </th>
                    )}
                    <td className={styles.teamCell}>
                      <TeamName side={s} home={i === 0} />
                    </td>
                    {view === "model" ? <ModelCells side={s} evThreshold={evThreshold} /> : <TippmixCells side={s} />}
                    {view === "tippmix" && i === 0 && (
                      <td rowSpan={2} className={`${styles.num} ${styles.margin} ${styles.c3}`} data-label="Árrés">
                        {g.tippmixMargin === null ? "–" : formatPct(g.tippmixMargin)}
                      </td>
                    )}
                    <td className={styles.action}>
                      <button type="button" className={styles.log} disabled={s.tippmixOdds === null}>
                        Rögzítés
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      ))}
    </section>
  );
}

function TeamName({ side, home }: { side: SideView; home: boolean }) {
  return (
    <>
      <span className={styles.team}>
        {side.team}
        <span className="visually-hidden">{home ? " (hazai)" : " (vendég)"}</span>
        {side.flags.includes("b2b") && (
          <span className={styles.b2b} title="Tegnap is játszott">
            B2B
          </span>
        )}
      </span>
      {side.form.length > 0 && (
        <span className={styles.form} aria-label={`Utolsó ${side.form.length} meccs különbsége`}>
          {side.form.map((m, k) => (
            <span key={k} className={m < 0 ? styles.formLoss : undefined}>
              {m > 0 ? `+${m}` : m < 0 ? `−${-m}` : "0"}
            </span>
          ))}
        </span>
      )}
    </>
  );
}

function Odds({ value, logged }: { value: number | null; logged: boolean }) {
  if (value === null) return <span className={styles.noPrice}>nincs ár</span>;
  return (
    <span className={logged ? styles.ringed : undefined}>
      {formatOdds(value)}
      {logged && (
        <>
          <svg aria-hidden="true" className={styles.ring} viewBox="0 0 64 32" preserveAspectRatio="none">
            <path d="M8 17c1-8 14-12 27-12 14 0 25 4 25 11 0 8-13 12-28 12C17 28 5 24 6 15c1-5 7-9 15-10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span className="visually-hidden"> (rögzítve)</span>
        </>
      )}
    </span>
  );
}

function ModelCells({ side, evThreshold }: { side: SideView; evThreshold: number }) {
  const ev = side.ev;
  return (
    <>
      <td className={`${styles.num} ${styles.prob} ${styles.c1}`} data-label="Modell">
        {formatPct(side.modelProb)}
        <span className={styles.bar} aria-hidden="true">
          <span style={{ inlineSize: `${side.modelProb * 100}%` }} />
        </span>
      </td>
      <td className={`${styles.num} ${styles.secondary} ${styles.c2}`} data-label="Fair">
        {formatOdds(side.modelFairOdds)}
      </td>
      <td className={`${styles.num} ${styles.price}`}>
        <Odds value={side.tippmixOdds} logged={side.logged} />
      </td>
      <td className={`${styles.num} ${styles.value}`}>
        {ev === null ? (
          "–"
        ) : ev >= evThreshold ? (
          <span className={styles.valueChip}>{formatPct(ev)}</span>
        ) : (
          <span className={ev > 0 ? styles.valueSoft : styles.valueNeg}>{formatPct(ev)}</span>
        )}
      </td>
      <td className={`${styles.num} ${styles.secondary} ${styles.c3}`} data-label="Tét">
        {side.kellyStake > 0 ? formatHuf(side.kellyStake) : "–"}
      </td>
    </>
  );
}

function TippmixCells({ side }: { side: SideView }) {
  return (
    <>
      <td className={`${styles.num} ${styles.price}`}>
        <Odds value={side.tippmixOdds} logged={side.logged} />
      </td>
      <td className={`${styles.num} ${styles.secondary} ${styles.c1}`} data-label="Fair esély">
        {side.tippmixFairProb === null ? "–" : formatPct(side.tippmixFairProb)}
      </td>
      <td className={`${styles.num} ${styles.secondary} ${styles.c2}`} data-label="Fair">
        {side.tippmixFairOdds === null ? "–" : formatOdds(side.tippmixFairOdds)}
      </td>
    </>
  );
}
