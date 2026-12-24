"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import AndroidApp, { ANDROID_APP } from "@/components/home/AndroidApp";
import { inr, short } from "@/lib/ppf";
import { calcSip } from "@/lib/sip";
import { CATS, TOOLS, type Cat, type Tool } from "@/lib/tools";
import styles from "./modern-home.module.css";

/* ---------- small hooks ---------- */

const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Eases a number toward its target, so results glide instead of jumping. */
function useTween(target: number, ms = 600) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const dur = calm() ? 0 : ms; // reduced motion: jump straight to the new value
    const start = performance.now(), a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = dur ? Math.min(1, (t - start) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      const cur = a + (target - a) * e;
      from.current = cur; setV(cur);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/** Adds data-in to children with data-reveal once they scroll into view. */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-in])");
    if (!els.length) return;
    if (calm() || !("IntersectionObserver" in window)) { els.forEach((el) => el.setAttribute("data-in", "")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute("data-in", ""); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  });
  return ref;
}

/** Pointer-follow highlight + a gentle 3D tilt for a card. */
function track(e: React.PointerEvent<HTMLElement>, tilt = 0) {
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty("--mx", `${x * 100}%`);
  el.style.setProperty("--my", `${y * 100}%`);
  if (tilt && !calm()) el.style.setProperty("--tilt", `perspective(1000px) rotateX(${(0.5 - y) * tilt}deg) rotateY(${(x - 0.5) * tilt}deg)`);
}
function untrack(e: React.PointerEvent<HTMLElement>) { e.currentTarget.style.removeProperty("--tilt"); }

/* ---------- hero: a live SIP you can play with ---------- */

const DW = 320, DH = 120;

function LiveSip() {
  const [amt, setAmt] = useState(10000);
  const [years, setYears] = useState(15);
  const res = useMemo(() => calcSip({ amt, rate: 12, years, stepUp: 0, lump: 0, inflation: 6 }), [amt, years]);
  const value = useTween(res.value);
  const invested = useTween(res.invested);

  const path = useMemo(() => {
    const top = res.value || 1;
    const pts = [{ x: 0, v: 0, i: 0 }, ...res.rows.map((r) => ({ x: r.year, v: r.value, i: r.invested }))];
    const X = (x: number) => (x / res.rows.length) * DW, Y = (v: number) => DH - (v / top) * (DH - 6);
    const line = (k: "v" | "i") => pts.map((p, n) => `${n ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p[k]).toFixed(1)}`).join(" ");
    return { v: line("v"), i: line("i"), area: `${line("v")} L${DW} ${DH} L0 ${DH} Z` };
  }, [res]);

  const gainShare = res.value ? (res.gains / res.value) * 100 : 0;

  return (
    <div className={styles.live} onPointerMove={(e) => track(e, 6)} onPointerLeave={untrack}>
      <div className={styles.liveTop}>
        <span className={styles.liveTag}><i /> Live · SIP at 12%</span>
        <Link href="/sip-calculator" className={styles.liveLink}>Open →</Link>
      </div>
      <p className={styles.liveK}>In {years} years, {short(amt)} a month becomes</p>
      <div className={styles.liveBig} aria-live="polite">{inr(Math.round(value))}</div>
      <p className={styles.liveSub}>You put in <b>{inr(Math.round(invested))}</b>. The market adds the rest.</p>

      <svg viewBox={`0 0 ${DW} ${DH}`} className={styles.liveChart} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="ndLive" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#f2a93b" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f2a93b" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={path.area} fill="url(#ndLive)" />
        <path d={path.i} className={styles.liveInv} />
        <path d={path.v} className={styles.liveVal} />
      </svg>

      <div className={styles.liveBar} aria-hidden>
        <span style={{ width: `${100 - gainShare}%` }} />
        <span style={{ width: `${gainShare}%` }} />
      </div>
      <div className={styles.liveLegend} aria-hidden><span>Your money</span><span>Growth {gainShare.toFixed(0)}%</span></div>

      <label className={styles.liveField}>
        <span>Monthly <b>{inr(amt)}</b></span>
        <input type="range" min={500} max={100000} step={500} value={amt} onChange={(e) => setAmt(+e.target.value)} />
      </label>
      <label className={styles.liveField}>
        <span>Years <b>{years}</b></span>
        <input type="range" min={1} max={40} value={years} onChange={(e) => setYears(+e.target.value)} />
      </label>
    </div>
  );
}

/* ---------- the calculators ---------- */

function ToolGrid() {
  const [cat, setCat] = useState<Cat | "all">("all");
  const [q, setQ] = useState("");
  const tabs = useMemo(() => [{ id: "all" as const, label: "All" }, ...CATS], []);
  const seg = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  // Slide the segmented-control highlight under the chosen tab.
  useEffect(() => {
    const place = () => {
      const el = seg.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [cat]);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return TOOLS.filter((t) => (cat === "all" || t.cat === cat) && (!n || `${t.title} ${t.code} ${t.blurb}`.toLowerCase().includes(n)));
  }, [cat, q]);

  return (
    <>
      <div className={styles.toolbar} data-reveal>
        <div className={styles.search}>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m13 13 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input type="search" placeholder="Search: tax, loan, pension…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a calculator" />
        </div>
        <div className={styles.seg} ref={seg} role="group" aria-label="Filter by topic">
          {pill && <span className={styles.segPill} style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden />}
          {tabs.map((t) => (
            <button key={t.id} type="button" aria-pressed={cat === t.id} onClick={() => setCat(t.id)}>{t.label}</button>
          ))}
        </div>
      </div>

      {list.length === 0 && <p className={styles.empty}>No calculator matches “{q}”. Try “tax”, “loan” or “pension”.</p>}

      <ul className={styles.grid} key={cat}>
        {list.map((t, i) => <ToolCard key={t.href} t={t} i={i} />)}
      </ul>
    </>
  );
}

function ToolCard({ t, i }: { t: Tool; i: number }) {
  const cat = CATS.find((c) => c.id === t.cat)!;
  return (
    <li style={{ ["--i" as string]: i }}>
      <Link href={t.href} className={styles.card} style={{ ["--tbg" as string]: t.bg, ["--tfg" as string]: t.fg }}
        onPointerMove={(e) => track(e, 5)} onPointerLeave={untrack}>
        <span className={styles.cardGlow} aria-hidden />
        <span className={styles.cardTop}>
          <span className={styles.tile} aria-hidden data-long={t.code.length > 3 || undefined}>{t.code}</span>
          <span className={styles.cardCat}>{cat.label}</span>
        </span>
        <b className={styles.cardTitle}>{t.title}<span> calculator</span></b>
        <span className={styles.cardBlurb}>{t.blurb}</span>
        <span className={styles.cardGo} aria-hidden>Open <i>→</i></span>
      </Link>
    </li>
  );
}

/* ---------- page ---------- */

const PRINCIPLES = [
  { t: "Shows its working", d: "Every answer comes with the formula, the rule that applied and a year-by-year table you can check.", icon: "M4 6h16M4 12h10M4 18h7" },
  { t: "Today's Indian rules", d: "Built on FY 2026-27 tax slabs, current small-savings rates and the new labour codes.", icon: "M12 3v18M5 8l7-5 7 5M6 21h12" },
  { t: "Private by design", d: "Nothing you type leaves your device. No sign-up, no tracking, and inputs are remembered only in your browser.", icon: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" },
];

export default function ModernHome() {
  const ref = useReveal();
  const marquee = [...TOOLS, ...TOOLS];

  return (
    <div className={styles.root} ref={ref}>
      {/* hero */}
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.eyebrow}><i /> {TOOLS.length} calculators · FY 2026-27 rules</p>
          <h1>
            <span>Know your numbers</span>
            <span className={styles.shine}>before you sign.</span>
          </h1>
          <p className={styles.lede}>
            Clear, honest calculators for deposits, loans, investments, tax and your salary.
            Every result shows its working, and nothing you type ever leaves your device.
          </p>
          <div className={styles.ctas}>
            <a href="#tools" className={styles.primary}>Explore calculators</a>
            <Link href="/income-tax-calculator" className={styles.secondary}>Work out my tax <span aria-hidden>→</span></Link>
            <AndroidApp />
          </div>
        </div>

        <div className={styles.stage}>
          <div className={styles.coin} aria-hidden><span><LogoMark size={64} filled /></span></div>
          <span className={`${styles.float} ${styles.f1}`} aria-hidden>PPF · 7.1%</span>
          <span className={`${styles.float} ${styles.f2}`} aria-hidden>Old vs new regime</span>
          <span className={`${styles.float} ${styles.f3}`} aria-hidden>GST 5 · 18 · 40%</span>
          <LiveSip />
        </div>
      </section>

      {/* marquee of every calculator */}
      <div className={styles.marquee} aria-hidden>
        <div className={styles.track}>
          {marquee.map((t, i) => (
            <span key={i} className={styles.chip}><b style={{ background: t.bg, color: t.fg }}>{t.code}</b>{t.title}</span>
          ))}
        </div>
      </div>

      {/* calculators */}
      <section id="tools" className={styles.tools}>
        <div className={styles.sectionHead} data-reveal>
          <p className={styles.kicker}>The toolkit</p>
          <h2>Every rupee, <span className={styles.shine}>worked out.</span></h2>
          <p>Savings, investing, loans, tax and your pay, each with its own carefully tuned calculator.</p>
        </div>
        <ToolGrid />
      </section>

      {/* principles */}
      <section className={styles.principles}>
        <div className={styles.sectionHead} data-reveal>
          <p className={styles.kicker}>Why Nidhi</p>
          <h2>Numbers you can <span className={styles.shine}>trust.</span></h2>
        </div>
        <div className={styles.pGrid}>
          {PRINCIPLES.map((p, i) => (
            <article key={p.t} className={styles.pCard} data-reveal style={{ ["--i" as string]: i }} onPointerMove={(e) => track(e)}>
              <span className={styles.pIcon} aria-hidden>
                <svg viewBox="0 0 24 24" width="22" height="22"><path d={p.icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* closing call */}
      <section className={styles.closing} data-reveal>
        <LogoMark size={44} filled />
        <h2>Nidhi means treasure.<br /><span className={styles.shine}>Let&apos;s count yours.</span></h2>
        <a href="#tools" className={styles.primary}>Pick a calculator</a>
      </section>

      <footer className={styles.foot}>
        <span className={styles.footBrand}><LogoMark size={20} /> Nidhi</span>
        <span>Estimates to help you plan, not financial or tax advice. Rules change, so check before you act.</span>
        <a href={ANDROID_APP}>Android app</a>
        <Link href="/privacy">App privacy policy</Link>
      </footer>
    </div>
  );
}
