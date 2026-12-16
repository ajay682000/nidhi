"use client";

import { useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { RETURNS, useNps } from "@/components/nps/useNps";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { MAX_LUMP, SMALL_CORPUS, TAX_FREE_PCT, type Sector } from "@/lib/nps";
import shell from "@/components/three/shell3d.module.css";
import styles from "./nps3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "New exit rule", d: "From December 2025, non-government subscribers can take up to 80% as a lump sum at 60; at least 20% must buy an annuity. Government employees stay at 60% and 40%." },
  { t: "Small corpus", d: "If the total is ₹8 lakh or less, you can withdraw all of it." },
  { t: "Tax on exit", d: "60% of the corpus is tax-free as a lump sum. The extra 20% isn't settled yet, so it's shown as taxable. Annuity income is taxed at your slab." },
  { t: "Tax while saving", d: "Old regime: up to ₹50,000 under 80CCD(1B), on top of 80C. New regime: only your employer's contribution (up to 14% of basic) under 80CCD(2)." },
  { t: "You can wait", d: "You can defer the lump sum or annuity and stay invested past 60. Leaving before 60 means at least 80% must buy an annuity." },
  { t: "Annuity rates", d: "Around 6–7% today and fixed when you buy. NPS returns are market-linked, not guaranteed." },
];

type N = ReturnType<typeof useNps>;

/**
 * NPS calculator for the 3D theme: its own UI. Scroll and a sun climbs over the horizon as
 * the years pass, growing with your corpus. At exit, the corpus becomes a gold bar you cut
 * in two: the lump sum you take, and the part that buys your monthly pension.
 * The maths and saved inputs come from useNps, the same as every other theme.
 */
export default function Nps3D() {
  const theme = useTheme();
  const motion = useMotion();
  const nps = useNps();
  const { s, res } = nps;
  const on = theme === "3d";
  const n = Math.max(1, res.rows.length);
  const top = res.corpus || 1;

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const ageEl = useRef<HTMLSpanElement>(null);
  const valEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el || !res.rows.length) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.12, 0.68) * (n - 1);
    const k = Math.floor(y), f = y - k;
    const v0 = res.rows[k].value, v1 = res.rows[Math.min(n - 1, k + 1)].value;
    el.style.setProperty("--y", (y / Math.max(1, n - 1)).toFixed(4));
    el.style.setProperty("--v", Math.sqrt((v0 + (v1 - v0) * f) / top).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const at = Math.round(y);
    if (at !== shown.current) {
      shown.current = at;
      if (ageEl.current) ageEl.current.textContent = String(res.rows[at].age);
      if (valEl.current) valEl.current.textContent = inr(res.rows[at].value);
    }
  }, on && motion && res.rows.length > 0);
  useQuiet([desk], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the sun rises toward exit ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="n4-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": 1, "--v": 1, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.sky}><div className={styles.sun}><b>{short(res.corpus)}</b></div></div>
            <div className={styles.floor}>
              {res.rows.filter((r) => r.age % 5 === 0).map((r) => (
                <span key={r.age} className={styles.post} style={vars({ "--d": (r.age - s.age) / n })}><b>{r.age}</b></span>
              ))}
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> National Pension System</p>
              <h1 id="n4-title"><span>Save toward</span><span className={shell.fx}>your sunrise.</span></h1>
              <p className={shell.lede}>Put a little into NPS every month and watch it rise until you retire. Then decide how much to take home and how much becomes a pension.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Plan my NPS</button>
                <span className={shell.cue} aria-hidden><i /> Scroll toward {s.exitAge}</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{inr(s.monthly)} a month, up {s.stepUp}% a year</p>
              <p className={shell.count}>Age <span ref={ageEl}>{s.age + 1}</span></p>
              <p className={shell.lede}>Your NPS is worth <b ref={valEl}>₹0</b>. The sun grows with it.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>Corpus at {s.exitAge}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.corpus)}</p>
              <p className={shell.lede}>{short(res.lump)} to take home and a pension of <b>{inr(res.pension)}</b> a month.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the plan <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="n4-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your plan</p>
          <h2 id="n4-desk-h">Cut the gold bar.</h2>
        </div>
        <div className={shell.split}>
          <Controls nps={nps} />
          <Result nps={nps} />
        </div>
      </section>

      <details className={shell.table}>
        <summary>See every year as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Age</th><th>Put in so far</th><th>Corpus</th></tr></thead>
            <tbody>
              {res.rows.map((r) => <tr key={r.age}><td>{r.age}</td><td>{inr(r.invested)}</td><td>{inr(r.value)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </details>

      <section className={shell.sec} aria-labelledby="n4-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="n4-notes-h">Before you exit.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate, not financial advice. Check the latest PFRDA rules and your annuity quotes before you exit.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ nps }: { nps: N }) {
  const { s, set } = nps;
  const num = (v: string, lo: number, hi: number) => clamp(+v || 0, lo, hi);
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="n4-m">Monthly contribution</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="n4-m" type="number" inputMode="numeric" min={0} step={500} value={s.monthly} onChange={(e) => set({ monthly: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>
      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="n4-age">Your age</label>
          <span className={shell.unit}><input id="n4-age" type="number" inputMode="numeric" min={18} max={74} value={s.age}
            onChange={(e) => { const age = Math.round(num(e.target.value, 18, 74)); set({ age, exitAge: Math.max(s.exitAge, age + 1) }); }} /></span>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="n4-exit">Exit at <span className={shell.hint}>usually 60</span></label>
          <span className={shell.unit}><input id="n4-exit" type="number" inputMode="numeric" min={s.age + 1} max={85} value={s.exitAge}
            onChange={(e) => set({ exitAge: Math.max(s.age + 1, Math.round(num(e.target.value, 19, 85))) })} /></span>
        </div>
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="n4-cur">NPS balance so far</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="n4-cur" type="number" inputMode="numeric" min={0} step={1000} value={s.current} onChange={(e) => set({ current: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="n4-ret">Expected return <span className={shell.hint}>a year</span></label>
        <div className={styles.retRow}>
          <span className={shell.unit}>
            <input id="n4-ret" type="number" inputMode="decimal" min={0} max={20} step={0.5} value={s.ret} onChange={(e) => set({ ret: num(e.target.value, 0, 20) })} />
            <span aria-hidden>%</span>
          </span>
          <div className={shell.chips}>
            {RETURNS.map((r) => <button key={r} type="button" aria-pressed={s.ret === r} onClick={() => set({ ret: r })}>{r}%</button>)}
          </div>
        </div>
        <p className={shell.under}>Roughly 8% for a debt-heavy mix, 10% balanced, 12% mostly equity.</p>
      </div>
      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="n4-step">Raise it by</label>
          <span className={shell.unit}>
            <input id="n4-step" type="number" inputMode="decimal" min={0} max={30} step={1} value={s.stepUp} onChange={(e) => set({ stepUp: num(e.target.value, 0, 30) })} />
            <span aria-hidden>%/yr</span>
          </span>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="n4-inf">Inflation</label>
          <span className={shell.unit}>
            <input id="n4-inf" type="number" inputMode="decimal" min={0} max={15} step={0.5} value={s.inflation} onChange={(e) => set({ inflation: num(e.target.value, 0, 15) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
      </div>
      <div className={shell.field}>
        <span className={shell.lab} id="n4-sector">You are</span>
        <div className={shell.seg} role="group" aria-labelledby="n4-sector" data-right={s.sector === "govt" || undefined}>
          <span aria-hidden />
          {([["private", "Private / all citizen"], ["govt", "Government"]] as [Sector, string][]).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={s.sector === v} onClick={() => set({ sector: v, lumpPct: Math.min(s.lumpPct, MAX_LUMP[v]) })}>
              {l}<small>up to {MAX_LUMP[v]}% lump sum</small>
            </button>
          ))}
        </div>
      </div>
      <ResetButton onReset={nps.reset} dirty={nps.dirty} className={shell.reset} />
    </form>
  );
}

/** The corpus as a gold bar with a cut you drag: lump sum on the left, annuity on the right. */
function Result({ nps }: { nps: N }) {
  const { s, set, res } = nps;
  const bar = useRef<HTMLDivElement>(null);
  const max = res.maxLump;
  const cut = Math.min(s.lumpPct, max);

  const fromX = (x: number) => {
    const r = bar.current?.getBoundingClientRect();
    if (r) set({ lumpPct: clamp(Math.round(((x - r.left) / r.width) * 100 / 5) * 5, 0, max) });
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const x0 = e.clientX;
    fromX(x0);
    drag(e, (dx) => fromX(x0 + dx));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, Home: -100, End: 100 }[e.key];
    if (d == null) return;
    e.preventDefault();
    set({ lumpPct: clamp(cut + d, 0, max) });
  };

  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>Corpus at {s.exitAge}</p>
        <p className={`${shell.big} ${shell.fx}`}>{inr(res.corpus)}</p>
        <p className={shell.sub}>You put in {short(res.invested)}; growth adds {short(res.gains)}{res.invested > 0 ? ` (${(res.corpus / res.invested).toFixed(1)}×)` : ""}</p>
      </div>

      <div className={styles.barWrap}>
        <div ref={bar} className={styles.bar} role="slider" tabIndex={0} aria-label="Share taken as a lump sum"
          aria-valuemin={0} aria-valuemax={max} aria-valuenow={cut} aria-valuetext={`${cut}% lump sum, ${100 - cut}% buys a pension`}
          onPointerDown={down} onKeyDown={key} style={vars({ "--c": cut / 100, "--free": TAX_FREE_PCT / 100, "--max": max / 100 })}>
          <span className={styles.lump}><i /></span>
          <span className={styles.ann}><i /></span>
          {max < 100 && <span className={styles.lock} aria-hidden />}
          {max > TAX_FREE_PCT && <span className={styles.free} aria-hidden><b>{TAX_FREE_PCT}% tax-free</b></span>}
          <span className={styles.knife} aria-hidden><b>{cut}%</b></span>
        </div>
        <p className={styles.barHint}>Drag the cut, or use the arrow keys. {max < 100 ? `At least ${100 - max}% must buy an annuity.` : ""}</p>
        {res.smallCorpus && res.corpus > 0 && <p className={shell.notice}>Corpus is {short(SMALL_CORPUS)} or less, so you can take all of it as a lump sum.</p>}
      </div>

      <dl className={shell.stats} aria-live="polite">
        <div>
          <dt>Lump sum</dt><dd>{short(res.lump)}</dd>
          <p className={styles.small}>{res.lumpTaxable > 0 ? <>{short(res.lumpTaxFree)} tax-free, <em>{short(res.lumpTaxable)} taxable</em></> : "All tax-free"}</p>
        </div>
        <div>
          <dt>Monthly pension</dt><dd data-pos>{inr(res.pension)}</dd>
          <p className={styles.small}>from {short(res.annuity)} at {s.annuityRate}%</p>
        </div>
      </dl>
      <p className={shell.notice}>That pension is worth about <b>{inr(res.pensionToday)}</b> a month in today&apos;s money, at {s.inflation}% inflation.</p>
      <div className={styles.annRow}>
        <label className={shell.lab} htmlFor="n4-ann">Annuity rate</label>
        <span className={shell.unit}>
          <input id="n4-ann" type="number" inputMode="decimal" min={0} max={12} step={0.25} value={s.annuityRate} onChange={(e) => set({ annuityRate: clamp(+e.target.value || 0, 0, 12) })} />
          <span aria-hidden>%</span>
        </span>
      </div>
    </section>
  );
}
