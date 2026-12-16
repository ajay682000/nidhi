"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import styles from "./home.module.css";
import { CATS, TOOLS, type Cat, type Tool } from "@/lib/tools";

export default function HomeTools() {
  const [cat, setCat] = useState<Cat | "all">("all");
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const match = (t: Tool) => !needle || `${t.title} ${t.code} ${t.blurb}`.toLowerCase().includes(needle);
    return CATS
      .filter((c) => cat === "all" || c.id === cat)
      .map((c) => ({ ...c, tools: TOOLS.filter((t) => t.cat === c.id && match(t)) }))
      .filter((g) => g.tools.length);
  }, [cat, q]);

  return (
    <>
      <div className={styles.controls}>
        <div className={styles.search}>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m13 13 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input type="search" placeholder="Find a calculator: tax, loan, pension…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a calculator" />
        </div>
        <div className={styles.chips} role="group" aria-label="Filter by topic">
          <button type="button" aria-pressed={cat === "all"} onClick={() => setCat("all")}>All</button>
          {CATS.map((c) => (
            <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>
      </div>

      {groups.length === 0 && <p className={styles.empty}>No calculator matches “{q}”. Try “tax”, “loan” or “pension”.</p>}

      {groups.map((g) => (
        <section key={g.id} className={styles.group} aria-labelledby={`cat-${g.id}`}>
          <div className={styles.groupHead}>
            <h2 id={`cat-${g.id}`}>{g.label}</h2>
            <span>{g.line}</span>
          </div>
          <ul className={styles.grid}>
            {g.tools.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className={styles.card} style={{ ["--tbg" as string]: t.bg, ["--tfg" as string]: t.fg }}>
                  <span className={styles.tile} aria-hidden data-long={t.code.length > 3 || undefined}>{t.code}</span>
                  <span className={styles.body}>
                    <b>{t.title} <span className={styles.calc}>calculator</span></b>
                    <span>{t.blurb}</span>
                  </span>
                  <span className={styles.arrow} aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
