"use client";

import { useState } from "react";
import type { Bucket } from "@/lib/model/calibration";
import { formatPct } from "@/lib/format";
import styles from "./Charts.module.css";
import { useWidth } from "./useWidth";

const M = { top: 12, right: 16, bottom: 40, left: 48 };
const TICKS = [0, 0.25, 0.5, 0.75, 1];

export function CalibrationChart({ buckets }: { buckets: Bucket[] }) {
  const [ref, width] = useWidth<HTMLDivElement>(360);
  const [active, setActive] = useState<number | null>(null);
  const size = Math.min(width, 420);
  const inner = size - M.left - M.right;
  const height = inner + M.top + M.bottom;
  const x = (p: number) => M.left + p * inner;
  const y = (p: number) => M.top + (1 - p) * inner;
  const a = active === null ? null : buckets[active];

  return (
    <figure className={styles.figure}>
      <div ref={ref} className={styles.plot}>
        <svg width={size} height={height} role="group" aria-label="Modell esélye a valós győzelmi aránnyal szemben, 10 százalékos sávokban">
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={x(0)} x2={x(1)} y1={y(t)} y2={y(t)} className={styles.grid} />
              <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(1)} className={styles.grid} />
              <text x={M.left - 8} y={y(t)} className={styles.axis} textAnchor="end" dominantBaseline="middle">
                {Math.round(t * 100)}%
              </text>
              <text x={x(t)} y={y(0) + 16} className={styles.axis} textAnchor="middle">
                {Math.round(t * 100)}%
              </text>
            </g>
          ))}
          <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} className={styles.baseline} />
          <text x={x(0.12) + 8} y={y(0.12) + 4} className={styles.axis}>
            tökéletes modell
          </text>
          <text x={x(0.5)} y={height - 4} className={styles.axisTitle} textAnchor="middle">
            Modell esélye
          </text>
          <text transform={`translate(12 ${y(0.5)}) rotate(-90)`} className={styles.axisTitle} textAnchor="middle">
            Valós győzelmi arány
          </text>
          {buckets.map((b, i) => (
            <g key={b.from}>
              <circle cx={x(b.predicted)} cy={y(b.actual)} r={active === i ? 7 : 5} className={styles.point} />
              <circle
                cx={x(b.predicted)}
                cy={y(b.actual)}
                r={14}
                className={styles.hit}
                tabIndex={0}
                role="button"
                aria-label={`${Math.round(b.from * 100)}–${Math.round(b.to * 100)}%: modell ${formatPct(b.predicted)}, valóság ${formatPct(b.actual)}, ${b.n} meccs`}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              />
            </g>
          ))}
        </svg>
        {a && active !== null && (
          <div className={styles.tooltip} style={{ left: Math.min(x(a.predicted) + 14, size - 180), top: Math.max(y(a.actual) - 70, 0) }}>
            <strong>
              {Math.round(a.from * 100)}–{Math.round(a.to * 100)}% sáv
            </strong>
            <span>Modell átlaga: {formatPct(a.predicted)}</span>
            <span>Valóság: {formatPct(a.actual)}</span>
            <span>{a.n} meccs</span>
          </div>
        )}
      </div>
      <details className={styles.tableView}>
        <summary>Táblázat</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Sáv</th>
              <th scope="col">Modell átlaga</th>
              <th scope="col">Valóság</th>
              <th scope="col">Meccs</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr key={b.from}>
                <td>
                  {Math.round(b.from * 100)}–{Math.round(b.to * 100)}%
                </td>
                <td>{formatPct(b.predicted)}</td>
                <td>{formatPct(b.actual)}</td>
                <td>{b.n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
