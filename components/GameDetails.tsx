"use client";

import { useId, useState } from "react";
import { priceLine, type LineInput } from "@/lib/analysis/lines";
import type { GameView } from "@/lib/analysis/view";
import { formatHuf, formatOdds, formatPct, formatSigned, formatTime, parseLine, parseOdds } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import type { PricePoint } from "@/lib/slate/store";
import type { SlipLeg } from "./slip";
import styles from "./GameDetails.module.css";

type Market = "spreads" | "totals";

const half = (x: number) => Math.round(x * 2) / 2;

export function GameDetails({
  game,
  history,
  settings,
  onAdd,
}: {
  game: GameView;
  history: PricePoint[];
  settings: Settings;
  onAdd: (leg: SlipLeg) => void;
}) {
  const [home, away] = game.sides;
  const favourite = game.expectedMargin >= 0 ? home.team : away.team;
  return (
    <div className={styles.details}>
      <dl className={styles.expect}>
        <div>
          <dt>Várható különbség</dt>
          <dd>
            {favourite} {formatSigned(Math.abs(game.expectedMargin))} pont
          </dd>
        </div>
        <div>
          <dt>Várható összpontszám</dt>
          <dd>{game.expectedTotal.toFixed(1).replace(".", ",")}</dd>
        </div>
      </dl>
      <PriceHistory history={history} teams={[home.team, away.team]} />
      <LineForm game={game} settings={settings} onAdd={onAdd} />
    </div>
  );
}

function PriceHistory({ history, teams }: { history: PricePoint[]; teams: string[] }) {
  return (
    <div className={styles.history}>
      <h3>Tippmix-szorzó változása</h3>
      <ul>
        {teams.map((team) => {
          const points = history.filter((p) => p.outcome === team);
          return (
            <li key={team}>
              <span className={styles.historyTeam}>{team}</span>
              {points.length === 0 ? (
                <span className={styles.muted}>még nincs adat</span>
              ) : points.length === 1 ? (
                <span>
                  {formatOdds(points[0].price)} <span className={styles.muted}>{formatTime(points[0].at)} óta változatlan</span>
                </span>
              ) : (
                <span className={styles.trail}>
                  {points.map((p, k) => (
                    <span key={p.at}>
                      {k > 0 && <span aria-hidden="true"> → </span>}
                      {formatOdds(p.price)} <span className={styles.muted}>{formatTime(p.at)}</span>
                    </span>
                  ))}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LineForm({ game, settings, onAdd }: { game: GameView; settings: Settings; onAdd: (leg: SlipLeg) => void }) {
  const id = useId();
  const [home, away] = game.sides;
  const [market, setMarket] = useState<Market>("spreads");
  const [side, setSide] = useState<string>("home");
  const [lineText, setLineText] = useState("");
  const [oddsText, setOddsText] = useState("");

  const line = parseLine(lineText);
  const odds = parseOdds(oddsText);
  const lineOk = line !== null && Number.isInteger(line * 2) && (market === "spreads" || line > 0);
  const input: LineInput | null =
    lineOk && odds !== null
      ? market === "spreads"
        ? { market, side: side as "home" | "away", line: line as number, odds }
        : { market, side: side as "over" | "under", line: line as number, odds }
      : null;
  const prediction = { expectedMargin: game.expectedMargin, expectedTotal: game.expectedTotal, homeWinProb: home.modelProb, lowData: game.lowData };
  const price = input ? priceLine(input, prediction, settings) : null;

  const linePlaceholder =
    market === "spreads"
      ? formatSigned(half(side === "home" ? -game.expectedMargin : game.expectedMargin))
      : half(game.expectedTotal).toFixed(1).replace(".", ",");

  const switchMarket = (m: Market) => {
    setMarket(m);
    setSide(m === "spreads" ? "home" : "over");
    setLineText("");
  };

  const add = () => {
    if (!input || !price) return;
    const team = side === "home" ? home.team : away.team;
    const shownLine = market === "spreads" ? formatSigned(input.line) : input.line.toFixed(1).replace(".", ",");
    onAdd({
      key: `${game.id}|${market}`,
      eventId: game.id,
      market,
      selection: market === "spreads" ? team : side === "over" ? "Over" : "Under",
      point: input.line,
      label: market === "spreads" ? `${team} ${shownLine}` : `${side === "over" ? "Több" : "Kevesebb"} mint ${shownLine}`,
      game: `${home.team} – ${away.team}`,
      odds: oddsText.trim(),
      modelProb: price.prob,
      valueFlag: price.ev >= settings.evThreshold,
    });
    setLineText("");
    setOddsText("");
  };

  return (
    <form className={styles.lineForm} onSubmit={(e) => (e.preventDefault(), add())} aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>Hendikep vagy összpontszám Tippmixről</h3>
      <div className={styles.fields}>
        <fieldset className={styles.segmented}>
          <legend className="visually-hidden">Piac</legend>
          {(["spreads", "totals"] as const).map((m) => (
            <label key={m}>
              <input type="radio" name={`${id}-market`} checked={market === m} onChange={() => switchMarket(m)} />
              {m === "spreads" ? "Hendikep" : "Összpontszám"}
            </label>
          ))}
        </fieldset>
        <label className={styles.field}>
          <span>{market === "spreads" ? "Csapat" : "Irány"}</span>
          <select value={side} onChange={(e) => setSide(e.target.value)}>
            {market === "spreads" ? (
              <>
                <option value="home">{home.team}</option>
                <option value="away">{away.team}</option>
              </>
            ) : (
              <>
                <option value="over">Több</option>
                <option value="under">Kevesebb</option>
              </>
            )}
          </select>
        </label>
        <label className={styles.field}>
          <span>Vonal</span>
          <input
            inputMode="decimal"
            value={lineText}
            onChange={(e) => setLineText(e.target.value)}
            placeholder={linePlaceholder}
            aria-invalid={lineText !== "" && !lineOk}
          />
        </label>
        <label className={styles.field}>
          <span>Tippmix-szorzó</span>
          <input
            inputMode="decimal"
            value={oddsText}
            onChange={(e) => setOddsText(e.target.value)}
            placeholder="1,87"
            aria-invalid={oddsText !== "" && odds === null}
          />
        </label>
        <button type="submit" className={styles.add} disabled={!price}>
          Szelvényre
        </button>
      </div>
      {lineText !== "" && !lineOk && <p className={styles.error}>A vonal 0,5-ös lépésekben adható meg, például −4,5 vagy 221,5.</p>}
      {oddsText !== "" && odds === null && <p className={styles.error}>Európai szorzót adj meg, például 1,85.</p>}
      {price && (
        <dl className={styles.result} aria-live="polite">
          <div>
            <dt>Modell esély</dt>
            <dd>{formatPct(price.prob)}</dd>
          </div>
          <div>
            <dt>Fair szorzó</dt>
            <dd>{formatOdds(price.fairOdds)}</dd>
          </div>
          <div>
            <dt>Value</dt>
            <dd className={price.ev >= settings.evThreshold ? styles.good : undefined}>{formatPct(price.ev)}</dd>
          </div>
          <div>
            <dt>Javasolt tét</dt>
            <dd>{price.kellyStake > 0 ? formatHuf(price.kellyStake) : "–"}</dd>
          </div>
        </dl>
      )}
    </form>
  );
}
