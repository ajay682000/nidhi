"use client";

import { useRef } from "react";
import { RATE_PRESETS, pct, useInterest, yrsOf } from "@/components/interest/useInterest";
import City3D from "@/components/three/City3D";
import { fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import ResetButton from "@/components/theme/ResetButton";
import { FREQS, fmtSpan, type Freq } from "@/lib/interest";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./interest3d.module.css";

const NOTES = [
  { t: "Simple interest", d: "P × R × T. Interest only ever on the principal. Flat-rate car and personal loan quotes, and interest paid out to you, work this way." },
  { t: "Compound interest", d: "Interest is added back and earns interest too. FDs, PPF, savings accounts and home loans all compound." },
  { t: "More often is better", d: "When you earn, that is. Quarterly compounding turns 8% into about 8.24% a year; when you borrow, it costs you." },
  { t: "Rule of 72", d: "72 ÷ the rate is roughly the years to double with compounding. At 8%, about 9 years." },
  { t: "Tax every year", d: "Interest is taxed at your slab rate each year, even when it's added back rather than paid out." },
];

type C = ReturnType<typeof useInterest>;

/**
 * Simple & compound interest for the 3D theme: its own UI. Two towers of coins rise side by side
 * as you scroll, simple interest in a straight line and compound interest pulling away. Then each
 * year's balance stands in a small city. Maths and saved inputs come from useInterest.
 */
export default function Interest3D() {
  const theme = useTheme();
  const motion = useMotion();
  const c = useInterest();
  const { s, res } = c;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const siEl = useRef<HTMLElement>(null);
  const ciEl = useRef<HTMLElement>(null);
  const yrEl = useRef<HTMLSpanElement>(null);
  const gapEl = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const city = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  const T = Math.max(res.t, 1 / 12);
  const r = s.rate / 100;
  const top = Math.max(1, res.ciTotal, res.siTotal);
  const si = (t: number) => s.principal * (1 + r * t);
  const ci = (t: number) => s.principal * Math.pow(1 + r / s.freq, s.freq * t);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.14, 0.7);
    const t = y * T;
    el.style.setProperty("--y", y.toFixed(4));
    el.style.setProperty("--hs", (si(t) / top).toFixed(4));
    el.style.setProperty("--hc", (ci(t) / top).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.72, 0.86).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.72, 0.8)), rise(p, 0.8, 0.9)]);
    const k = Math.round(t * 12);
    if (k !== shown.current) {
      shown.current = k;
      const at = k / 12;
      if (siEl.current) siEl.current.textContent = short(si(at));
      if (ciEl.current) ciEl.current.textContent = short(ci(at));
      if (yrEl.current) yrEl.current.textContent = k === 0 ? "Day one" : fmtSpan(at);
      if (gapEl.current) gapEl.current.textContent = inr(ci(at) - si(at));
    }
  }, on && motion);
  useQuiet([desk, city], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  const still = vars({ "--y": 1, "--hs": (res.siTotal / top).toFixed(4), "--hc": (res.ciTotal / top).toFixed(4), "--done": 1 });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- two towers ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="ic3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : still}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.towers}>
              <span className={styles.plate} />
              <span className={styles.tower} data-k="si"><i /><b ref={siEl}>{short(res.siTotal)}</b><em>Simple</em></span>
              <span className={styles.tower} data-k="ci"><i /><b ref={ciEl}>{short(res.ciTotal)}</b><em>Compound</em></span>
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Simple &amp; compound interest</p>
              <h1 id="ic3-title"><span>Interest on interest.</span><span className={shell.fx}>Watch it pull away.</span></h1>
              <p className={shell.lede}>Simple interest pays on your principal alone. Compound interest adds it back, so next time it pays on the interest too.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Work it out</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to stack the coins</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}><span ref={yrEl}>Day one</span> at {s.rate}%</p>
              <p className={shell.count}>+<span ref={gapEl}>₹0</span></p>
              <p className={shell.lede}>more with compounding than with simple interest on {inr(s.principal)}.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>After {fmtSpan(res.t)}, compounding adds</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.extra)}</p>
              <p className={shell.lede}>{inr(res.ci)} of compound interest against {inr(res.si)} of simple interest.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the numbers <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="ic3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your lump sum</p>
          <h2 id="ic3-desk-h">Principal, rate, time.</h2>
        </div>
        <div className={shell.split}>
          <Controls c={c} />
          <Result c={c} />
        </div>
      </section>

      {res.valid && res.rows.length > 0 && (
        <section ref={city} className={shell.sec} aria-labelledby="ic3-city-h">
          <div className={shell.head}>
            <p className={shell.kicker}>Year by year</p>
            <h2 id="ic3-city-h">The gap keeps growing.</h2>
            <p className={shell.lede}>Each year has two bars: simple on the left, compound on the right. The bright top is interest earned on interest.</p>
          </div>
          <City3D
            top={Math.max(...res.rows.map((x) => s.principal + Math.max(x.ci, x.si)))}
            label={`Simple and compound balance for each of ${res.rows.length} years`}
            hint="Tap a year to read it."
            axisY="↑ balance"
            axisX={`${fmtSpan(res.t)} →`}
            rows={res.rows.map((x) => ({
              key: x.year,
              label: <>{x.t % 1 ? fmtSpan(x.t) : `Year ${x.year}`}: simple <b>{inr(s.principal + x.si)}</b>, compound <b>{inr(s.principal + x.ci)}</b>, a gap of {inr(x.ci - x.si)}</>,
              bars: [
                { parts: [s.principal, x.si], colors: ["var(--ic-p)", "var(--ic-si)"] },
                { parts: [s.principal, x.si, Math.max(0, x.ci - x.si)], colors: ["var(--ic-p)", "var(--ic-si)", "var(--ic-ci)"] },
              ],
            }))}
          />
        </section>
      )}

      <section className={shell.sec} aria-labelledby="ic3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="ic3-notes-h">Make time work for you.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>Before tax. Banks may round interest differently each period.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ c }: { c: C }) {
  const { s, set, setMode, ci } = c;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <span className={shell.lab} id="ic3-mode">Show me</span>
        <div className={shell.seg} role="group" aria-labelledby="ic3-mode" data-right={ci || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={!ci} onClick={() => setMode("si")}>Simple</button>
          <button type="button" aria-pressed={ci} onClick={() => setMode("ci")}>Compound</button>
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="ic3-p">Principal</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="ic3-p" type="number" inputMode="numeric" min={0} step={1000} value={s.principal}
            onChange={(e) => set({ principal: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="ic3-r">Interest rate <span className={shell.hint}>{s.rate}% a year</span></label>
        <input id="ic3-r" className={shell.range} type="range" min={1} max={20} step={0.25} value={Math.min(20, Math.max(1, s.rate))}
          style={vars({ "--t": (Math.min(20, Math.max(1, s.rate)) - 1) / 19 })} onChange={(e) => set({ rate: +e.target.value })} />
        <div className={shell.chips}>
          {RATE_PRESETS.map((r) => <button key={r} type="button" aria-pressed={s.rate === r} onClick={() => set({ rate: r })}>{r}%</button>)}
        </div>
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="ic3-t">Time</span>
        <div className={styles.two} role="group" aria-labelledby="ic3-t">
          <span className={shell.unit}>
            <input type="number" inputMode="numeric" min={0} max={50} aria-label="Years" value={s.years}
              onChange={(e) => set({ years: Math.max(0, Math.min(50, Math.round(+e.target.value || 0))) })} />
            <span aria-hidden>years</span>
          </span>
          <span className={shell.unit}>
            <input type="number" inputMode="numeric" min={0} max={11} aria-label="Months" value={s.months}
              onChange={(e) => set({ months: Math.max(0, Math.min(11, Math.round(+e.target.value || 0))) })} />
            <span aria-hidden>months</span>
          </span>
        </div>
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="ic3-f">Compounded</span>
        <div className={shell.chips} role="group" aria-labelledby="ic3-f">
          {FREQS.map((f) => <button key={f.f} type="button" aria-pressed={s.freq === f.f} onClick={() => set({ freq: f.f as Freq })}>{f.label}</button>)}
        </div>
        <p className={shell.under}>Effective rate {pct(c.res.eff)} a year.</p>
      </div>
      <ResetButton onReset={c.reset} dirty={c.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ c }: { c: C }) {
  const { s, res, ci, freq, head } = c;
  if (!res.valid) return <section className={`${shell.panel} ${shell.sticky}`}><p className={shell.sub}>Enter a principal and a time to see the interest.</p></section>;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>{ci ? `Compound interest, ${freq.short}` : "Simple interest"}</p>
        <p className={`${shell.big} ${shell.fx}`}>{inr(head.interest)}</p>
        <p className={shell.sub}>Total {inr(head.total)} after {fmtSpan(res.t)}.</p>
      </div>
      <dl className={shell.stats}>
        <div><dt>Principal</dt><dd>{inr(s.principal)}</dd></div>
        <div><dt>{ci ? "Simple would be" : "Compound would be"}</dt><dd>{inr(ci ? res.si : res.ci)}</dd></div>
        <div><dt>Compounding adds</dt><dd data-pos>{inr(res.extra)}</dd></div>
        <div><dt>Effective rate</dt><dd>{pct(ci ? res.eff : s.rate / 100)}</dd></div>
        <div data-wide><dt>Money doubles in</dt><dd>{yrsOf(ci ? res.doubleCi : res.doubleSi)}</dd></div>
      </dl>
    </section>
  );
}
