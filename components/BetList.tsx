"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removeBet, settleBetByHand } from "@/app/(app)/fogadasok/actions";
import type { BetStatus } from "@/db/schema";
import type { BetView } from "@/lib/bets/manage";
import { statusLabel } from "@/lib/bets/labels";
import { formatDateTime, formatHuf, formatOdds, formatPct } from "@/lib/format";
import { STRATEGY_LABELS } from "./slip";
import styles from "./BetList.module.css";

type Manual = Exclude<BetStatus, "pending">;
const MANUAL: Manual[] = ["won", "lost", "push", "void"];

export function BetList({ bets }: { bets: BetView[] }) {
  if (bets.length === 0) {
    return (
      <p className={styles.empty}>
        Még nincs rögzített fogadás. A <Link href="/">Mai meccsek</Link> oldalon a „Szelvényre” gombbal kezdhetsz.
      </p>
    );
  }
  const open = bets.filter((b) => b.status === "pending");
  const done = bets.filter((b) => b.status !== "pending");
  return (
    <>
      <h2 className={styles.section}>Nyitott ({open.length})</h2>
      {open.length === 0 ? <p className={styles.muted}>Nincs nyitott fogadás.</p> : <Table bets={open} />}
      <h2 className={styles.section}>Lezárt ({done.length})</h2>
      {done.length === 0 ? <p className={styles.muted}>Még nincs lezárt fogadás.</p> : <Table bets={done} />}
    </>
  );
}

function Table({ bets }: { bets: BetView[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">Rögzítve</th>
          <th scope="col">Szelvény</th>
          <th scope="col">Stratégia</th>
          <th scope="col" className={styles.num}>Tét</th>
          <th scope="col" className={styles.num}>Szorzó</th>
          <th scope="col">Állapot</th>
          <th scope="col" className={styles.num}>Profit</th>
          <th scope="col" className={styles.num}>CLV</th>
          <th scope="col"><span className="visually-hidden">Műveletek</span></th>
        </tr>
      </thead>
      <tbody>
        {bets.map((b) => (
          <Row key={b.id} bet={b} />
        ))}
      </tbody>
    </table>
  );
}

function Row({ bet }: { bet: BetView }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [choice, setChoice] = useState<Manual>("won");
  const clvs = bet.legs.map((l) => l.clv).filter((c): c is number => c !== null);
  const clv = clvs.length ? clvs.reduce((a, b) => a + b, 0) / clvs.length : null;

  const settle = () =>
    start(async () => {
      await settleBetByHand(bet.id, choice);
      router.refresh();
    });
  const remove = () =>
    start(async () => {
      await removeBet(bet.id);
      router.refresh();
    });

  return (
    <tr className={bet.overdue ? styles.overdue : undefined}>
      <td data-label="Rögzítve" className={styles.date}>
        {formatDateTime(bet.createdAt.toISOString())}
      </td>
      <td className={styles.slipCell}>
        <ul className={styles.legs}>
          {bet.legs.map((l, i) => (
            <li key={i}>
              <span className={styles.pick}>{l.label}</span> <span className={styles.odds}>{formatOdds(l.odds)}</span>
              <span className={styles.game}>
                {l.game} · {formatDateTime(l.commenceIso)}
                {bet.legs.length > 1 && l.result !== "pending" && ` · ${statusLabel(l.result).toLowerCase()}`}
              </span>
            </li>
          ))}
        </ul>
        {bet.note && <span className={styles.note}>{bet.note}</span>}
      </td>
      <td data-label="Stratégia">{STRATEGY_LABELS[bet.strategy]}</td>
      <td data-label="Tét" className={styles.num}>{formatHuf(bet.stake)}</td>
      <td data-label="Szorzó" className={`${styles.num} ${styles.strong}`}>{formatOdds(bet.totalOdds)}</td>
      <td data-label="Állapot">
        <span className={styles.status} data-status={bet.status}>
          {statusLabel(bet.status)}
        </span>
        {bet.overdue && <span className={styles.flag}>lejárt, ellenőrizd</span>}
      </td>
      <td data-label="Profit" className={`${styles.num} ${styles.strong}`}>
        {bet.profit === null ? "–" : `${bet.profit > 0 ? "+" : bet.profit < 0 ? "−" : ""}${formatHuf(Math.abs(bet.profit))}`}
      </td>
      <td data-label="CLV" className={styles.num}>{clv === null ? "–" : formatPct(clv)}</td>
      <td className={styles.actions}>
        {bet.status === "pending" && (
          <span className={styles.settle}>
            <label>
              <span className="visually-hidden">Kézi eredmény</span>
              <select value={choice} onChange={(e) => setChoice(e.target.value as Manual)} disabled={busy}>
                {MANUAL.map((s) => (
                  <option key={s} value={s}>{statusLabel(s)}</option>
                ))}
              </select>
            </label>
            <button type="button" onClick={settle} disabled={busy}>Lezárás</button>
          </span>
        )}
        {confirming ? (
          <span className={styles.confirm}>
            Biztosan törlöd?
            <button type="button" onClick={remove} disabled={busy}>Törlés</button>
            <button type="button" onClick={() => setConfirming(false)} disabled={busy}>Mégse</button>
          </span>
        ) : (
          <button type="button" className={styles.quiet} onClick={() => setConfirming(true)}>Törlés</button>
        )}
      </td>
    </tr>
  );
}
