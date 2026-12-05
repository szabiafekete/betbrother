"use client";

import { useId, useState, useTransition } from "react";
import { createBet } from "@/app/(app)/actions";
import { accumulator } from "@/lib/math/odds";
import { flatStake, kellyStake } from "@/lib/math/stake";
import { formatHuf, formatOdds, formatPct, parseOdds } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import { defaultStrategy, STRATEGY_LABELS, type SlipLeg, type StrategyKey } from "./slip";
import styles from "./BetSlip.module.css";

function suggestedStake(legs: SlipLeg[], s: Settings): number {
  const flat = flatStake(s.bankroll, s.flatStakePct);
  if (legs.length !== 1) return flat;
  const [leg] = legs;
  const odds = parseOdds(leg.odds);
  if (odds === null || leg.modelProb === null) return flat;
  const kelly = kellyStake(leg.modelProb, odds, s.bankroll, s.kellyFraction, s.maxStakePct);
  return kelly > 0 ? kelly : flat;
}

export function BetSlip({
  legs,
  settings,
  onChange,
  onSaved,
}: {
  legs: SlipLeg[];
  settings: Settings;
  onChange: (legs: SlipLeg[]) => void;
  onSaved: (message: string) => void;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(true);
  // Suggestions follow the slip until the user types their own value.
  const [stakeOverride, setStake] = useState<string | null>(null);
  const [strategyOverride, setStrategy] = useState<StrategyKey | null>(null);
  const stake = stakeOverride ?? String(suggestedStake(legs, settings));
  const strategy = strategyOverride ?? defaultStrategy(legs);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, startSaving] = useTransition();

  const parsed = legs.map((l) => ({ leg: l, odds: parseOdds(l.odds) }));
  const allOdds = parsed.every((p) => p.odds !== null);
  const allProbs = legs.every((l) => l.modelProb !== null);
  const combined = allOdds ? accumulator(parsed.map((p) => ({ d: p.odds as number, p: p.leg.modelProb ?? 0 }))) : null;
  const ev = combined && allProbs ? combined.ev : null;
  const kind = legs.length === 1 ? "Egyes" : `${legs.length}-es kötés`;

  const setOdds = (key: string, odds: string) => onChange(legs.map((l) => (l.key === key ? { ...l, odds } : l)));
  const remove = (key: string) => onChange(legs.filter((l) => l.key !== key));

  const submit = () =>
    startSaving(async () => {
      const result = await createBet({
        stake,
        strategy,
        note,
        legs: legs.map((l) => ({ eventId: l.eventId, market: l.market, selection: l.selection, point: l.point, odds: l.odds, modelProb: l.modelProb })),
      });
      if (result.ok) {
        const odds = combined ? formatOdds(combined.odds) : "";
        onSaved(`Rögzítve: ${kind.toLowerCase()}, ${formatHuf(Number(stake.replace(/\s/g, "")))} × ${odds}.`);
      } else {
        setErrors(result.errors);
      }
    });

  return (
    <aside className={styles.slip} aria-labelledby={`${id}-title`}>
      <button type="button" className={styles.head} aria-expanded={expanded} aria-controls={`${id}-body`} onClick={() => setExpanded((v) => !v)}>
        <span id={`${id}-title`} className={styles.title}>
          Szelvény
        </span>
        <span className={styles.summary}>
          {kind}
          {combined && <strong>{formatOdds(combined.odds)}</strong>}
        </span>
      </button>

      {expanded && (
        <form id={`${id}-body`} className={styles.body} onSubmit={(e) => (e.preventDefault(), submit())}>
          <ol className={styles.legs}>
            {legs.map((l, i) => (
              <li key={l.key}>
                <div className={styles.legText}>
                  <span className={styles.pick}>{l.label}</span>
                  <span className={styles.game}>{l.game}</span>
                  {l.modelProb !== null && <span className={styles.game}>Modell {formatPct(l.modelProb)}</span>}
                </div>
                <label className={styles.oddsField}>
                  <span className="visually-hidden">{l.label} szorzója</span>
                  <input
                    inputMode="decimal"
                    value={l.odds}
                    onChange={(e) => setOdds(l.key, e.target.value)}
                    aria-invalid={parseOdds(l.odds) === null || !!errors[`legs.${i}.odds`]}
                  />
                </label>
                <button type="button" className={styles.remove} onClick={() => remove(l.key)} aria-label={`${l.label} törlése a szelvényről`}>
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ol>

          {!allOdds && <p className={styles.error}>Európai szorzót adj meg, például 1,85.</p>}

          <dl className={styles.totals}>
            <div>
              <dt>Eredő szorzó</dt>
              <dd>{combined ? formatOdds(combined.odds) : "–"}</dd>
            </div>
            <div>
              <dt>Modell esély</dt>
              <dd>{combined && allProbs ? formatPct(combined.p) : "–"}</dd>
            </div>
            <div>
              <dt>Value</dt>
              <dd className={ev !== null && ev >= settings.evThreshold ? styles.good : undefined}>{ev === null ? "–" : formatPct(ev)}</dd>
            </div>
          </dl>
          {legs.length > 1 && ev !== null && ev < 0 && (
            <p className={styles.warn}>A kötés value-ja negatív, mert a Tippmix árrése minden meccsel tovább szorzódik.</p>
          )}

          <div className={styles.row}>
            <label className={styles.field}>
              <span>Tét (Ft)</span>
              <input
                inputMode="numeric"
                value={stake}
                onChange={(e) => setStake(e.target.value)}
                aria-invalid={!!errors.stake}
                aria-describedby={errors.stake ? `${id}-stake-error` : undefined}
              />
            </label>
            <label className={styles.field}>
              <span>Stratégia</span>
              <select value={strategy} onChange={(e) => setStrategy(e.target.value as StrategyKey)}>
                {Object.entries(STRATEGY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {errors.stake && (
            <p id={`${id}-stake-error`} className={styles.error}>
              {errors.stake}
            </p>
          )}
          <label className={`${styles.field} ${styles.note}`}>
            <span>Megjegyzés (nem kötelező)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
          </label>
          {(errors.legs || errors.form) && <p className={styles.error}>{errors.legs ?? errors.form}</p>}

          <button type="submit" className={styles.save} disabled={saving || !allOdds}>
            {saving ? "Mentés…" : "Fogadás rögzítése"}
          </button>
          <p className={styles.hint}>A fogadást a Tippmixen teszed meg, ez a gomb csak a naplóba menti.</p>
        </form>
      )}
    </aside>
  );
}
