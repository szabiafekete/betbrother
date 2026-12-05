"use client";

import { useRouter } from "next/navigation";
import { Fragment, useMemo, useState, useTransition } from "react";
import { refreshOdds, type RefreshResult } from "@/app/(app)/actions";
import type { GameView, SideView } from "@/lib/analysis/view";
import { formatHuf, formatOdds, formatPct, formatTime } from "@/lib/format";
import type { SlateData } from "@/lib/slate/load";
import { BetSlip } from "./BetSlip";
import { GameDetails } from "./GameDetails";
import type { SlipLeg } from "./slip";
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

function nextResetTime(): string {
  const now = new Date();
  return formatTime(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString());
}

function noticeText(status: RefreshResult["status"], fetchedAt: string | null): string {
  switch (status) {
    case "fresh":
      return "Friss Tippmix-szorzók betöltve.";
    case "recent":
      return fetchedAt ? `Két percen belül nem kérek újra. A szorzók ${formatTime(fetchedAt)}-kor frissültek.` : "Két percen belül nem kérek újra.";
    case "blocked":
      return `Elfogyott a mai kérés-keret, a tárolt szorzókat látod. ${nextResetTime()}-kor újraindul.`;
    case "error":
      return "A PropLine most nem válaszol, a tárolt szorzókat látod.";
  }
}

export function SlateView({ games, history, settings, notice, fetchedAt, sample = false }: SlateData & { sample?: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<View>("model");
  const [onlyValue, setOnlyValue] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [slip, setSlip] = useState<SlipLeg[]>([]);
  const [message, setMessage] = useState<string | null>(notice ? noticeText(notice, fetchedAt) : null);
  const [refreshing, startRefresh] = useTransition();

  const groups = useMemo(() => {
    const shown = onlyValue ? games.filter((g) => g.sides.some((s) => s.flags.includes("value"))) : games;
    return groupByNight(sortGames(shown, view));
  }, [games, onlyValue, view]);

  const cols = view === "model" ? 8 : 7;

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const addLeg = (leg: SlipLeg) =>
    setSlip((prev) => {
      const same = prev.find((l) => l.key === leg.key);
      if (same && same.selection === leg.selection && same.point === leg.point) return prev.filter((l) => l.key !== leg.key);
      return [...prev.filter((l) => l.key !== leg.key), leg];
    });

  const sideLeg = (g: GameView, s: SideView): SlipLeg => ({
    key: `${g.id}|h2h`,
    eventId: g.id,
    market: "h2h",
    selection: s.team,
    point: null,
    label: s.team,
    game: `${g.sides[0].team} – ${g.sides[1].team}`,
    odds: s.tippmixOdds === null ? "" : formatOdds(s.tippmixOdds),
    modelProb: s.modelProb,
    valueFlag: s.flags.includes("value"),
  });

  const onRefresh = () =>
    startRefresh(async () => {
      const r = await refreshOdds();
      setMessage(noticeText(r.status, r.fetchedAt));
      router.refresh();
    });

  return (
    <div className={styles.layout} data-slip={slip.length ? "open" : undefined}>
    <section aria-labelledby="slate-title" className={slip.length ? styles.withSlip : undefined}>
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
        <button type="button" className={styles.refresh} onClick={onRefresh} disabled={refreshing || sample} aria-busy={refreshing}>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" className={refreshing ? styles.spin : undefined}>
            <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {refreshing ? "Frissítés…" : "Frissítés"}
        </button>
        {sample && <span className={styles.sample}>Mintaadatok</span>}
      </div>

      <p role="status" className={message ? styles.notice : "visually-hidden"}>
        {message}
      </p>

      {groups.length === 0 && (
        <p className={styles.empty}>
          {onlyValue ? "Most egyik meccsen sincs value a beállított küszöb felett." : "A következő 36 órában nincs NBA-meccs Tippmix-szorzóval."}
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
                  <span className="visually-hidden">Szelvény</span>
                </th>
              </tr>
            </thead>
            {group.games.map((g) => {
              const expanded = open.has(g.id);
              return (
                <tbody key={g.id} className={styles.game}>
                  {g.sides.map((s, i) => {
                    const onSlip = slip.some((l) => l.key === `${g.id}|h2h` && l.selection === s.team);
                    return (
                      <tr key={s.team} className={i === 0 ? styles.homeRow : styles.awayRow}>
                        {i === 0 && (
                          <th scope="rowgroup" rowSpan={2} className={styles.start}>
                            <span className={styles.time}>{g.time}</span>
                            {g.lowData && <span className={styles.lowData}>kevés adat</span>}
                            <button
                              type="button"
                              className={styles.more}
                              aria-expanded={expanded}
                              aria-controls={`details-${g.id}`}
                              onClick={() => toggleOpen(g.id)}
                            >
                              {expanded ? "Bezárás" : "Részletek"}
                            </button>
                          </th>
                        )}
                        <td className={styles.teamCell}>
                          <TeamName side={s} home={i === 0} />
                        </td>
                        {view === "model" ? <ModelCells side={s} evThreshold={settings.evThreshold} /> : <TippmixCells side={s} />}
                        {view === "tippmix" && i === 0 && (
                          <td rowSpan={2} className={`${styles.num} ${styles.margin} ${styles.c3}`} data-label="Árrés">
                            {g.tippmixMargin === null ? "–" : formatPct(g.tippmixMargin)}
                          </td>
                        )}
                        <td className={styles.action}>
                          <button
                            type="button"
                            className={styles.log}
                            aria-pressed={onSlip}
                            disabled={s.tippmixOdds === null}
                            onClick={() => addLeg(sideLeg(g, s))}
                          >
                            {onSlip ? "Szelvényen" : "Szelvényre"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {expanded && (
                    <tr className={styles.detailsRow} id={`details-${g.id}`}>
                      <td colSpan={cols}>
                        <GameDetails game={g} history={history[g.id] ?? []} settings={settings} onAdd={addLeg} />
                      </td>
                    </tr>
                  )}
                </tbody>
              );
            })}
          </table>
        </div>
      ))}
    </section>

      {slip.length > 0 && (
        <BetSlip
          legs={slip}
          settings={settings}
          onChange={setSlip}
          onSaved={(text) => {
            setSlip([]);
            setMessage(text);
            router.refresh();
          }}
        />
      )}
    </div>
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
        <span className={styles.form} aria-label={`Utolsó ${side.form.length} meccs pontkülönbsége`}>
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
  if (value === null) return <span className={styles.noPrice}>nincs Tippmix ár</span>;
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
