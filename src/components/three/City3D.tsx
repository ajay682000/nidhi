"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { vars } from "./scroll3d";
import styles from "./city3d.module.css";

export type CityBar = { parts: number[]; colors: string[] }; // stacked bottom → top
export type CityRow = { key: number; label: ReactNode; bars: CityBar[] };

/** A bar's faces share one background: the parts as hard colour stops, bottom to top. */
function fill(b: CityBar) {
  const total = b.parts.reduce((a, v) => a + Math.max(0, v), 0) || 1;
  let at = 0;
  const stops = b.parts.map((v, i) => {
    const from = (at / total) * 100;
    at += Math.max(0, v);
    return `${b.colors[i]} ${from.toFixed(2)}% ${((at / total) * 100).toFixed(2)}%`;
  });
  return { bg: `linear-gradient(to top, ${stops.join(", ")})`, top: b.colors[b.colors.length - 1], total };
}

/**
 * Year-by-year values as a small city of 3D bars, shared by the 3D theme's pages.
 * Each row is a year with one or more bars side by side; tap a year, or use the arrow keys, to read it.
 */
export default function City3D({ rows, top, label, hint, axisX, axisY }: {
  rows: CityRow[];
  top: number;
  label: string; // what the chart shows, for screen readers
  hint: ReactNode; // shown until a year is picked
  axisX?: string;
  axisY?: string;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const at = sel != null ? Math.min(sel, rows.length - 1) : null;
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const d = e.key === "ArrowRight" ? 1 : -1;
    setSel((v) => Math.max(0, Math.min(rows.length - 1, v == null ? (d > 0 ? 0 : rows.length - 1) : v + d)));
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.field} role="group" tabIndex={0} aria-label={`${label}. Left and right arrow keys read each year.`} onKeyDown={key}>
        {axisY && <span className={styles.axisY} aria-hidden>{axisY}</span>}
        <div className={styles.city} style={vars({ "--n": rows.length })}>
          {rows.map((r, k) => (
            <button key={r.key} type="button" tabIndex={-1} className={styles.slot} aria-pressed={at === k} aria-label={`Year ${r.key}`}
              onClick={() => setSel(at === k ? null : k)}>
              {r.bars.map((b, i) => {
                const f = fill(b);
                return <i key={i} style={vars({ "--h": (Math.max(0, f.total) / (top || 1)).toFixed(4), "--bg": f.bg, "--top": f.top })} />;
              })}
            </button>
          ))}
        </div>
        {axisX && <span className={styles.axisX} aria-hidden>{axisX}</span>}
      </div>
      <p className={styles.read} aria-live="polite">{at != null ? rows[at].label : hint}</p>
    </div>
  );
}
