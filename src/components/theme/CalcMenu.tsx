"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATS, TOOLS } from "@/lib/tools";
import styles from "./theme.module.css";

/**
 * The "Calculators" button and its searchable menu of every calculator, returned
 * separately so the Modern nav can place the panel outside its blurred bar (a
 * backdrop-filter on an ancestor would stop the panel's own blur from working).
 */
export function useCalcMenu(variant: "nav" | "minimal" = "nav") {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const id = `nd-menu-${variant}`;

  // Close the menu whenever the route changes.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) { setLastPath(path); setOpen(false); setQ(""); }

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const click = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("mousedown", click); };
  }, [open]);

  const groups = useMemo(() => {
    const n = q.trim().toLowerCase();
    return CATS.map((c) => ({
      ...c,
      tools: TOOLS.filter((t) => t.cat === c.id && (!n || `${t.title} ${t.code} ${t.blurb}`.toLowerCase().includes(n))),
    })).filter((g) => g.tools.length);
  }, [q]);

  const button = (
    <button ref={btn} type="button" className={`${styles.menuBtn} ${variant === "minimal" ? styles.menuBtnMinimal : ""}`}
      aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
        {[2, 7, 12].flatMap((x) => [2, 7, 12].map((y) => <rect key={`${x}${y}`} x={x - 1} y={y - 1} width="3.2" height="3.2" rx="1" fill="currentColor" />))}
      </svg>
      <span>Calculators</span>
    </button>
  );

  const panel = open && (
    <div ref={panelRef} id={id} className={`${styles.menu} ${variant === "minimal" ? styles.menuMinimal : ""}`} role="dialog" aria-label="All calculators">
      <div className={styles.menuSearch}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m13 13 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search calculators" aria-label="Search calculators" />
      </div>
      <div className={styles.menuGroups}>
        {groups.length === 0 && <p className={styles.menuEmpty}>Nothing matches “{q}”.</p>}
        {groups.map((g) => (
          <section key={g.id}>
            <h3>{g.label}</h3>
            <ul>
              {g.tools.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} aria-current={path === t.href ? "page" : undefined} onClick={() => setOpen(false)}>
                    <span className={styles.menuTile} style={{ background: t.bg, color: t.fg }} aria-hidden>{t.code}</span>
                    <span>{t.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );

  return { open, button, panel };
}

/** Button and panel together; the panel drops from the right edge of a positioned parent (Minimal theme). */
export default function CalcMenu() {
  const { button, panel } = useCalcMenu("minimal");
  return <>{button}{panel}</>;
}
