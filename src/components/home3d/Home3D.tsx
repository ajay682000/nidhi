"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/Logo";
import AndroidApp, { ANDROID_APP } from "@/components/home/AndroidApp";
import { stage } from "@/components/three/stage";
import { useTheme } from "@/lib/theme";
import { inr } from "@/lib/ppf";
import { calcSip } from "@/lib/sip";
import { CATS, TOOLS, type Cat } from "@/lib/tools";
import styles from "./home3d.module.css";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rise = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

const SIP = { amt: 10000, rate: 12, years: 15 };

const PRINCIPLES = [
  { t: "Shows its working", d: "Every answer comes with the formula, the rule that applied and a year-by-year table you can check.", icon: "M4 6h16M4 12h10M4 18h7" },
  { t: "Today's Indian rules", d: "Built on FY 2026-27 tax slabs, current small-savings rates and the new labour codes.", icon: "M12 3v18M5 8l7-5 7 5M6 21h12" },
  { t: "Private by design", d: "Nothing you type leaves your device. No sign-up, no tracking; inputs are remembered only in your browser.", icon: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" },
];

/** The calculators grouped by the money question each group answers. */
const TOPICS: { id: Cat; q: string; color: string; icon: string; desc: string }[] = [
  { id: "save", q: "Where should my savings sit?", color: "#2fb39b", icon: "M4 6h16v13H4zM12 9.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM7 19v2M17 19v2",
    desc: "Fixed deposits and post office schemes, compared on what you actually keep after tax." },
  { id: "invest", q: "How much will it grow?", color: "#5b8cf0", icon: "M3 17l6-6 4 4 8-8M15 7h6v6",
    desc: "SIPs, provident fund and NPS, projected year by year and shown in today's money." },
  { id: "plan", q: "What will it cost me later?", color: "#e9824a", icon: "M4 20V10M10 20V6M16 20v-8M22 20H2M3 6l6-3 6 4 6-4",
    desc: "Your monthly budget, inflation, simple and compound interest, and whether to rent or buy your home." },
  { id: "loan", q: "What will this loan really cost?", color: "#ef6f5e", icon: "M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6",
    desc: "Your EMI, the total interest you pay, and whether a no-cost offer is really free." },
  { id: "tax", q: "How much tax do I owe?", color: "#e3a21a", icon: "M19 5L5 19M7 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    desc: "This year's tax under both regimes, plus HRA, GST and TDS, worked out line by line." },
  { id: "job", q: "What is my job really paying?", color: "#a477f0", icon: "M3 8h18v12H3zM8 8V5h8v3M3 13h18",
    desc: "A pay rise in rupees, and the gratuity you take with you when you leave." },
];
const N = TOPICS.length;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Whether the visitor is fine with motion. On the server, assume they are. */
const REDUCE = "(prefers-reduced-motion: reduce)";
const subMotion = (cb: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useMotion = () => useSyncExternalStore(subMotion, () => !window.matchMedia(REDUCE).matches, () => true);

/**
 * Home page for the 3D theme. A cinematic scroll: the headline beside a spinning
 * gold coin, then ₹10,000 a month stacking up into fifteen years of coins, then
 * a pinned section where a gold vault dial clicks round to each topic and that
 * topic's calculators fly in beside it.
 */
export default function Home3D() {
  const theme = useTheme();
  const hero = useRef<HTMLElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const year = useRef<HTMLSpanElement>(null);
  const yearVal = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const topics = useRef<HTMLElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const knobs = useRef<(HTMLButtonElement | null)[]>([]);
  const pills = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const motion = useMotion();

  const sip = useMemo(() => calcSip({ ...SIP, stepUp: 0, lump: 0, inflation: 6 }), []);

  // Tell the WebGL scene to stage the home hero, and how tall each year's stack is.
  useEffect(() => {
    if (theme !== "3d") return;
    const top = sip.value || 1;
    stage.stacks = sip.rows.map((r) => Math.max(1, Math.round((r.value / top) * 24)));
    stage.mode = "home";
    return () => { stage.mode = "field"; stage.hero = 0; stage.quiet = 0; };
  }, [theme, sip]);

  // Scroll choreography for the hero copy and the category universe.
  useEffect(() => {
    if (theme !== "3d") return;
    const calm = window.matchMedia(REDUCE).matches;
    let raf = 0, turn = 0, shown = -1;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const vh = window.innerHeight;

      // hero: 0 → 1 across its pinned height
      const h = hero.current;
      if (h) {
        const r = h.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        stage.hero = p;
        stage.heroEnd = h.offsetTop + h.offsetHeight - vh;
        const show = [
          1 - rise(p, 0.16, 0.26),
          rise(p, 0.27, 0.34) * (1 - rise(p, 0.6, 0.66)),
          rise(p, 0.67, 0.74),
        ];
        steps.current.forEach((el, i) => {
          if (!el) return;
          const o = show[i];
          el.style.opacity = String(o);
          el.style.transform = calm ? "" : `translate3d(0, ${(1 - o) * (i === 0 && p > 0.1 ? -40 : 40)}px, 0) scale(${0.96 + o * 0.04})`;
          el.style.filter = calm || o > 0.98 ? "" : `blur(${(1 - o) * 8}px)`;
          el.style.visibility = o < 0.01 ? "hidden" : "visible";
        });
        const sp = clamp((p - 0.3) / 0.6);
        const yr = Math.max(1, Math.min(SIP.years, Math.ceil(sp * SIP.years)));
        if (year.current) year.current.textContent = String(yr);
        if (yearVal.current) yearVal.current.textContent = inr(sip.rows[yr - 1].value);
        if (bar.current) bar.current.style.transform = `scaleX(${sp})`;
      }

      // topics: which one is selected, and how far the dial has turned
      const tl = topics.current, dl = dial.current;
      if (tl) {
        const r = tl.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        const idx = Math.min(N - 1, Math.floor(p * N));
        if (idx !== shown) { shown = idx; setActive(idx); }
        // while the topics are pinned, send the drifting coins into the distance
        stage.quiet = r.top < vh * 0.6 && r.bottom > vh * 0.4 ? 1 : 0;
        if (dl && !calm && r.top < vh && r.bottom > 0) {
          // the dial rests on each topic, then clicks to the next with a small overshoot
          const f0 = clamp(p * N - 0.5, 0, N - 1), fi = Math.floor(f0);
          const want = fi + smooth(clamp((f0 - fi - 0.35) / 0.3));
          turn += (want - turn) * 0.16;
          dl.style.setProperty("--turn", String(turn));
          const R = dl.clientWidth * 0.5;
          knobs.current.forEach((el, i) => {
            if (!el) return;
            // the selected topic sits at 3 o'clock, by the pointer
            const a = ((i - turn) * (360 / N) * Math.PI) / 180;
            const near = Math.max(0, Math.cos(a));
            el.style.transform = `translate(-50%, -50%) translate(${Math.cos(a) * R}px, ${Math.sin(a) * R}px) scale(${0.78 + near * 0.34})`;
          });
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [theme, sip]);

  // On narrow screens the pills scroll sideways: keep the selected one in view.
  useEffect(() => {
    const strip = pills.current, pill = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !pill || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({ left: pill.offsetLeft - (strip.clientWidth - pill.offsetWidth) / 2, behavior: motion ? "smooth" : "auto" });
  }, [active, motion]);

  /** Jump to a topic: scroll to the middle of its stretch of the pinned section. */
  const go = (i: number) => {
    const tl = topics.current;
    if (!tl) return;
    const top = tl.offsetTop + ((i + 0.5) / N) * (tl.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: motion ? "smooth" : "auto" });
  };

  const final = sip.value, invested = sip.invested;

  return (
    <div className={styles.root}>
      {/* hero: pinned while the scene plays */}
      <section ref={hero} className={styles.hero} aria-label="Introduction">
        <div className={styles.pin}>
          <div ref={(el) => { steps.current[0] = el; }} className={`${styles.step} ${styles.step0}`}>
            <p className={styles.eyebrow}><i /> {TOOLS.length} calculators · FY 2026-27 rules</p>
            <h1><span>Know your numbers</span><span className={styles.gold}>before you sign.</span></h1>
            <p className={styles.lede}>Clear, honest calculators for deposits, loans, investments, tax and your salary. Every result shows its working, and nothing you type leaves your device.</p>
            <div className={styles.ctas}>
              <a href="#topics" className={styles.primary}>Explore calculators</a>
              <span className={styles.cue} aria-hidden><i /> Scroll to watch it grow</span>
            </div>
            <AndroidApp />
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${styles.step} ${styles.stepTop}`} aria-hidden>
            <p className={styles.kicker}>₹10,000 a month · 12% a year</p>
            <h2>Watch it stack up,<br /><span className={styles.gold}>year by year.</span></h2>
            <p className={styles.counter}>Year <span ref={year}>1</span> · <span ref={yearVal}>{inr(sip.rows[0].value)}</span></p>
            <span className={styles.track}><span ref={bar} /></span>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${styles.step} ${styles.stepTop}`}>
            <p className={styles.kicker}>After {SIP.years} years</p>
            <h2 className={styles.big}>{inr(final)}</h2>
            <p className={styles.lede}>You put in {inr(invested)}. Compounding adds the other {inr(final - invested)}.</p>
            <Link href="/sip-calculator" className={styles.secondary}>Try your own numbers <span aria-hidden>→</span></Link>
          </div>
        </div>
      </section>

      {/* calculators by topic: a vault dial clicks round as you scroll */}
      <section ref={topics} id="topics" className={styles.topics} aria-labelledby="nd3d-topics">
        <div className={styles.tPin} style={{ ["--tc" as string]: TOPICS[active].color }}>
          <div className={styles.tHead}>
            <p className={styles.kicker}>Calculators by topic</p>
            <h2 id="nd3d-topics">What are you working out?</h2>
            <nav ref={pills} className={styles.pills} aria-label="Calculator topics">
              {TOPICS.map((tp, i) => (
                <button key={tp.id} type="button" onClick={() => go(i)} aria-current={i === active || undefined}
                  style={{ ["--pc" as string]: tp.color }}>
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden><path d={tp.icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  {CATS.find((c) => c.id === tp.id)?.label}
                </button>
              ))}
            </nav>
          </div>

          <div className={styles.dialWrap}>
            <div ref={dial} className={styles.dial}>
              <span className={styles.rim} aria-hidden />
              <span className={styles.face} aria-hidden>
                <b>{TOOLS.filter((t) => t.cat === TOPICS[active].id).length}</b>
                <small>{TOOLS.filter((t) => t.cat === TOPICS[active].id).length === 1 ? "calculator" : "calculators"}</small>
              </span>
              <span className={styles.pointer} aria-hidden />
              <div aria-hidden>
                {TOPICS.map((tp, i) => (
                  <button key={tp.id} type="button" ref={(el) => { knobs.current[i] = el; }} className={styles.knob}
                    onClick={() => go(i)} tabIndex={-1} data-on={i === active || undefined}
                    style={{ ["--pc" as string]: tp.color }}>
                    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d={tp.icon} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.panels}>
            {TOPICS.map((tp, i) => {
              const label = CATS.find((c) => c.id === tp.id)?.label ?? "";
              const tools = TOOLS.filter((t) => t.cat === tp.id);
              return (
                <div key={tp.id} className={styles.panel} style={{ ["--pc" as string]: tp.color }}
                  data-state={i < active ? "before" : i > active ? "after" : "on"}
                  inert={motion && i !== active}>
                  <p className={styles.tTag}>{label}</p>
                  <h3 className={styles.tTitle}>
                    {tp.q.split(" ").map((word, wi) => <span key={wi} style={{ ["--k" as string]: wi }}>{word} </span>)}
                  </h3>
                  <p className={styles.tDesc}>{tp.desc}</p>
                  <ul className={styles.tCards}>
                    {tools.map((t, j) => (
                      <li key={t.href} style={{ ["--j" as string]: j }}>
                        <Link href={t.href} className={styles.tCard}
                          style={{ ["--tbg" as string]: t.bg, ["--tfg" as string]: t.fg }}>
                          <span className={styles.mini} aria-hidden data-long={t.code.length > 3 || undefined}>{t.code}</span>
                          <b>{t.title}<span> calculator</span></b>
                          <span className={styles.blurb}>{t.blurb}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <ol className={styles.steps} aria-hidden>
            {TOPICS.map((tp, i) => <li key={tp.id} data-on={i <= active || undefined} />)}
          </ol>
        </div>
      </section>

      {/* principles, rising out of depth */}
      <section className={styles.why}>
        <div className={styles.whyHead} data-3d="swing">
          <p className={styles.kicker}>Why Nidhi</p>
          <h2>Numbers you can <span className={styles.gold}>trust.</span></h2>
        </div>
        <div className={styles.whyGrid}>
          {PRINCIPLES.map((p) => (
            <article key={p.t} className={styles.whyCard} data-3d="zoom">
              <span className={styles.num} aria-hidden>
                <svg viewBox="0 0 24 24" width="22" height="22"><path d={p.icon} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.closing} data-3d="zoom">
        <LogoMark size={48} filled />
        <h2>Nidhi means treasure.<br /><span className={styles.gold}>Let&apos;s count yours.</span></h2>
        <a href="#topics" className={styles.primary}>Pick a calculator</a>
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
