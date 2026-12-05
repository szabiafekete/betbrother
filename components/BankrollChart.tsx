"use client";

import { useState } from "react";
import { formatDateTime, formatHuf } from "@/lib/format";
import styles from "./Charts.module.css";
import { useWidth } from "./useWidth";

type Point = { date: string | null; bankroll: number };

const compact = new Intl.NumberFormat("hu-HU", { notation: "compact", maximumFractionDigits: 1 });
const HEIGHT = 260;
const M = { top: 16, right: 16, bottom: 28, left: 64 };

/** Round tick values (steps of 1, 2, 2.5 or 5 × 10ⁿ) covering [min, max]. */
function niceTicks(min: number, max: number, target = 4) {
  const raw = (max - min) / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const first = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let t = first; t <= max + step / 2; t += step) out.push(t);
  return out;
}

export function BankrollChart({ points, start }: { points: Point[]; start: number }) {
  const [ref, width] = useWidth<HTMLDivElement>(720);
  const [active, setActive] = useState<number | null>(null);

  const values = points.map((p) => p.bankroll);
  const lo = Math.min(start, ...values);
  const hi = Math.max(start, ...values);
  const pad = Math.max((hi - lo) * 0.08, start * 0.01);
  const grid = niceTicks(lo - pad, hi + pad);
  const yMin = grid[0];
  const yMax = grid[grid.length - 1];
  const innerW = Math.max(width - M.left - M.right, 10);
  const innerH = HEIGHT - M.top - M.bottom;
  const x = (i: number) => M.left + (points.length > 1 ? (i / (points.length - 1)) * innerW : innerW / 2);
  const y = (v: number) => M.top + (1 - (v - yMin) / (yMax - yMin)) * innerH;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.bankroll).toFixed(1)}`).join("");

  const pick = (clientX: number, rect: DOMRect) => {
    const rel = clientX - rect.left - M.left;
    const i = points.length > 1 ? Math.round((rel / innerW) * (points.length - 1)) : 0;
    setActive(Math.max(0, Math.min(points.length - 1, i)));
  };

  const a = active === null ? null : points[active];
  const change = a && active ? a.bankroll - points[active - 1].bankroll : null;

  return (
    <figure className={styles.figure}>
      <div ref={ref} className={styles.plot}>
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Bankroll ${formatHuf(start)}-ról ${formatHuf(values.at(-1) ?? start)}-ra ${points.length - 1} lezárt fogadás alatt`}
          tabIndex={0}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") setActive((v) => Math.min(points.length - 1, (v ?? -1) + 1));
            if (e.key === "ArrowLeft") setActive((v) => Math.max(0, (v ?? points.length) - 1));
            if (e.key === "Escape") setActive(null);
          }}
          onBlur={() => setActive(null)}
        >
          {grid.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={M.left + innerW} y1={y(t)} y2={y(t)} className={styles.grid} />
              <text x={M.left - 8} y={y(t)} className={styles.axis} textAnchor="end" dominantBaseline="middle">
                {compact.format(t)} Ft
              </text>
            </g>
          ))}
          <line x1={M.left} x2={M.left + innerW} y1={y(start)} y2={y(start)} className={styles.baseline} />
          <text x={M.left + innerW} y={y(start) - 6} className={styles.axis} textAnchor="end">
            kezdő bankroll
          </text>
          <text x={M.left} y={HEIGHT - 8} className={styles.axis}>
            1.
          </text>
          <text x={M.left + innerW} y={HEIGHT - 8} className={styles.axis} textAnchor="end">
            {points.length - 1}. lezárt fogadás
          </text>
          <path d={path} className={styles.line} />
          {a && active !== null && (
            <g>
              <line x1={x(active)} x2={x(active)} y1={M.top} y2={M.top + innerH} className={styles.crosshair} />
              <circle cx={x(active)} cy={y(a.bankroll)} r={4.5} className={styles.dot} />
            </g>
          )}
        </svg>
        {a && active !== null && (
          <div className={styles.tooltip} style={{ left: Math.min(x(active) + 12, width - 180), top: Math.max(y(a.bankroll) - 64, 0) }}>
            <strong>{formatHuf(a.bankroll)}</strong>
            <span>{a.date ? formatDateTime(a.date) : "Kezdés"}</span>
            {change !== null && <span>{`${change >= 0 ? "+" : "−"}${formatHuf(Math.abs(change))} ezen a fogadáson`}</span>}
          </div>
        )}
      </div>
      <details className={styles.tableView}>
        <summary>Táblázat</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Lezárva</th>
              <th scope="col">Bankroll</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={i}>
                <td>{i}</td>
                <td>{p.date ? formatDateTime(p.date) : "kezdés"}</td>
                <td>{formatHuf(p.bankroll)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
