"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { CATS, TOOLS, type Tool } from "@/lib/tools";
import ThemeSwitch from "./ThemeSwitch";
import styles from "./theme.module.css";

/** Floating glass navigation for the Modern and 3D themes: brand, where you are, every calculator, theme switch. */
export default function ModernNav({ tool }: { tool?: Tool }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const path = usePathname();

  // Close the menu whenever the route changes.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) { setLastPath(path); setOpen(false); setQ(""); }

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const click = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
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

  return (
    <div className={`${styles.navWrap} nd-fancy`} data-scrolled={scrolled || open || undefined}>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/" className={styles.navBrand} aria-label="Nidhi home">
          <LogoMark size={26} filled />
          <span>Nidhi</span>
        </Link>
        {tool && (
          <span className={styles.crumb}>
            <span aria-hidden>/</span>
            <span className={styles.crumbTile} style={{ background: tool.bg, color: tool.fg }} aria-hidden>{tool.code.slice(0, 3)}</span>
            <span className={styles.crumbText}>{tool.title}</span>
          </span>
        )}
        <span className={styles.navSpacer} />
        <button ref={btn} type="button" className={styles.menuBtn} aria-expanded={open} aria-controls="nd-menu"
          onClick={() => setOpen((o) => !o)}>
          <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
            {[2, 7, 12].flatMap((x) => [2, 7, 12].map((y) => <rect key={`${x}${y}`} x={x - 1} y={y - 1} width="3.2" height="3.2" rx="1" fill="currentColor" />))}
          </svg>
          <span>Calculators</span>
        </button>
        <ThemeSwitch className={styles.navSwitch} />
      </nav>

      {open && (
        <div ref={panel} id="nd-menu" className={styles.menu} role="dialog" aria-label="All calculators">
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
      )}
    </div>
  );
}
