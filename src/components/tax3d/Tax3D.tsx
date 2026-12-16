"use client";

import { useRef, useState } from "react";
import { AGES, useTax } from "@/components/tax/useTax";
import { clamp, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { LIMITS, STD_DED, type Regime, type RegimeResult, type SlabLine, type TaxInputs } from "@/lib/tax";
import shell from "@/components/three/shell3d.module.css";
import styles from "./tax3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "New regime is the default", d: "Salaried people can pick either regime every year when filing. People with business income can switch back to the new regime only once." },
  { t: "Nothing up to ₹12 lakh", d: "In the new regime a rebate of up to ₹60,000 wipes out tax on taxable income up to ₹12 lakh (₹12.75 lakh of salary). Just above it, marginal relief caps your tax at the income over ₹12 lakh." },
  { t: "Old regime slabs", d: "They start at ₹2.5 lakh (₹3 lakh for 60–79, ₹5 lakh for 80+), with a ₹12,500 rebate up to ₹5 lakh taxable." },
  { t: "Surcharge", d: "10% above ₹50 lakh, 15% above ₹1 crore and 25% above ₹2 crore (plus 37% above ₹5 crore in the old regime), with marginal relief at each step." },
  { t: "New Income-tax Act", d: "From April 2026 the 1961 Act is replaced. “Assessment year” becomes “tax year” and section numbers change (87A is now 157), but the rates stay the same." },
  { t: "Not covered", d: "Capital gains, lottery and other special-rate income. Enter the exempt HRA from your payslip or Form 16, or work it out with the HRA calculator." },
];

type T = ReturnType<typeof useTax>;
type NumKey = Exclude<keyof TaxInputs, "age">;

const slabLabel = (l: SlabLine) => (l.to == null ? `${short(l.from)}+` : `${short(l.from)}–${short(l.to)}`);
/** Where the staircase ends: a bit past the income, and never before the last real slab. */
const axisEnd = (r: RegimeResult) => Math.max(r.taxable * 1.12, (r.slabs[r.slabs.length - 1]?.from || 0) * 1.25);

/**
 * Income tax calculator for the 3D theme: its own UI. Scroll and your income climbs the tax
 * slabs like a staircase, each step taking its cut. Then the two regimes sit on a balance,
 * which tips toward the one that costs more. The maths and saved inputs come from useTax.
 */
export default function Tax3D() {
  const theme = useTheme();
  const motion = useMotion();
  const tx = useTax();
  const { view } = tx;
  const on = theme === "3d";
  const best = view.best === "new" ? view.nw : view.old;
  const end = axisEnd(view.nw);

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const incEl = useRef<HTMLSpanElement>(null);
  const slabEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const stair = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const inc = rise(p, 0.12, 0.68) * view.nw.taxable;
    el.style.setProperty("--inc", (inc / end).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const k = Math.round(inc / 10000);
    if (k !== shown.current) {
      shown.current = k;
      if (incEl.current) incEl.current.textContent = inr(k * 10000);
      const line = view.nw.slabs.find((l) => inc <= (l.to ?? Infinity)) || view.nw.slabs[0];
      if (slabEl.current) slabEl.current.textContent = `${line.rate}%`;
    }
  }, on && motion);
  useQuiet([desk, stair], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- climbing the slabs ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="t4-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--inc": view.nw.taxable / end, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <Stairs r={view.nw} end={end} />
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> FY 2026-27 · Tax year 2026-27</p>
              <h1 id="t4-title"><span>Every rupee climbs</span><span className={shell.fx}>its own step.</span></h1>
              <p className={shell.lede}>Income tax works in slabs: each step of your income is taxed at its own rate. Work out both regimes, side by side, and see which leaves you more.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Work out my tax</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to climb</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>New regime · taxable income</p>
              <p className={shell.count}><span ref={incEl}>₹0</span></p>
              <p className={shell.lede}>The next rupee is taxed at <b ref={slabEl}>0%</b>. The rupees below it keep their lower rates.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>Your tax for the year</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(best.total)}</p>
              <p className={shell.lede}>
                {view.diff < 1 ? "Both regimes cost the same here." : <>in the <b>{view.best} regime</b>, {inr(view.diff)} less than the {view.best === "new" ? "old" : "new"} one.</>}
              </p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Enter my income <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="t4-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your return</p>
          <h2 id="t4-desk-h">Weigh the two regimes.</h2>
        </div>
        <div className={shell.split}>
          <Controls tx={tx} />
          <Result tx={tx} />
        </div>
      </section>

      <SlabSection tx={tx} secRef={stair} />

      <details className={shell.table}>
        <summary>See how each regime is worked out</summary>
        <div className={styles.bdGrid}>
          <Breakdown r={view.nw} title="New regime" />
          <Breakdown r={view.old} title="Old regime" />
        </div>
      </details>

      <section className={shell.sec} aria-labelledby="t4-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="t4-notes-h">Before you file.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate for resident individuals, not tax advice. Check incometax.gov.in or a tax professional before filing.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

/** The slabs as 3D steps laid out along the income axis, each filling as income passes over it. */
function Stairs({ r, end, label = false }: { r: RegimeResult; end: number; label?: boolean }) {
  const top = Math.max(...r.slabs.map((l) => l.rate), 1);
  return (
    <div className={styles.stairs} data-label={label || undefined}>
      {r.slabs.map((l) => {
        const to = Math.min(l.to ?? end, end);
        if (l.from >= end) return null;
        return (
          <span key={l.from} className={styles.slab}
            style={vars({ "--a": l.from / end, "--w": (to - l.from) / end, "--r": Math.max(0.06, l.rate / top) })}>
            <i />
            <b>{l.rate}%</b>
            {label && <small>{slabLabel(l)}<br />{l.tax > 0 ? short(l.tax) : "—"}</small>}
          </span>
        );
      })}
      <span className={styles.marker} />
    </div>
  );
}

function Money({ k, id, label, hint, tx }: { k: NumKey; id: string; label: string; hint?: string; tx: T }) {
  return (
    <div className={shell.field}>
      <label className={shell.lab} htmlFor={id}>{label} {hint && <span className={shell.hint}>{hint}</span>}</label>
      <div className={shell.money}>
        <span aria-hidden>₹</span>
        <input id={id} type="number" inputMode="numeric" min={0} step={1000} value={tx.s[k]}
          onChange={(e) => tx.set({ [k]: Math.max(0, +e.target.value || 0) } as Partial<TaxInputs>)} />
      </div>
    </div>
  );
}

function Controls({ tx }: { tx: T }) {
  const { s, set, oldDedNow } = tx;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <Money tx={tx} k="salary" id="t4-sal" label="Salary or pension" hint="gross, for the year" />
      <p className={shell.under}>{s.salary > 0 ? `${short(s.salary)} a year · ${inr(s.salary / 12)} a month` : " "}</p>
      <Money tx={tx} k="other" id="t4-oth" label="Other income" hint="interest, rent after 30%" />
      <div className={shell.field}>
        <span className={shell.lab} id="t4-age">Your age</span>
        <div className={shell.chips} role="group" aria-labelledby="t4-age">
          {AGES.map((a) => <button key={a.v} type="button" aria-pressed={s.age === a.v} onClick={() => set({ age: a.v })}>{a.label}</button>)}
        </div>
      </div>
      <Money tx={tx} k="empNps" id="t4-enps" label="Employer's NPS" hint="80CCD(2), both regimes" />
      <details className={styles.ded}>
        <summary>Deductions for the old regime <span>{short(oldDedNow)}</span></summary>
        <Money tx={tx} k="hra" id="t4-hra" label="HRA exemption" hint="the exempt part" />
        <Money tx={tx} k="c80" id="t4-80c" label="80C" hint={`max ${short(LIMITS.c80)}`} />
        <Money tx={tx} k="d80" id="t4-80d" label="80D health insurance" hint="₹25K, ₹50K for parents 60+" />
        <Money tx={tx} k="nps1b" id="t4-nps" label="NPS, 80CCD(1B)" hint={`max ${short(LIMITS.nps1b)}`} />
        <Money tx={tx} k="homeInt" id="t4-home" label="Home loan interest" hint={`max ${short(LIMITS.homeInt)}`} />
        <Money tx={tx} k="otherDed" id="t4-od" label="Other deductions" hint="80E, 80G, 80TTA, prof. tax" />
      </details>
      <p className={shell.under}>Standard deduction of {short(STD_DED.new)} (new) or {short(STD_DED.old)} (old) is applied to salary automatically.</p>
      <ResetButton onReset={tx.reset} dirty={tx.dirty} className={shell.reset} />
    </form>
  );
}

/** A balance: the regime that costs more sinks. */
function Result({ tx }: { tx: T }) {
  const { view, oldDedNow } = tx;
  const { nw, old } = view;
  const big = Math.max(nw.total, old.total, 1);
  const tilt = clamp(((old.total - nw.total) / big) * 14, -14, 14);
  const pan = (r: RegimeResult, name: string) => {
    const win = view.diff >= 1 && view.best === r.regime;
    return (
      <div className={styles.pan} data-win={win || undefined}>
        <span className={styles.dish} style={vars({ "--m": clamp(r.total / big, 0.08, 1) })}><i /><i /><i /></span>
        <p className={styles.panName}>{name}{win && <em> · lower</em>}</p>
        <p className={styles.panTax}>{inr(r.total)}</p>
        <p className={styles.panSub}>{inr(r.total / 12)}/mo · {r.effRate.toFixed(1)}%</p>
      </div>
    );
  };
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>{view.diff < 1 ? "Both regimes" : `The ${view.best} regime saves`}</p>
        <p className={`${shell.big} ${shell.fx}`}>{view.diff < 1 ? "Equal" : inr(view.diff)}</p>
        <p className={shell.sub}>{view.diff < 1 ? "cost the same at this income." : `a year, or ${inr(view.diff / 12)} a month.`}</p>
      </div>
      <div className={styles.scale} role="img" aria-label={`New regime ${inr(nw.total)}, old regime ${inr(old.total)}`} style={vars({ "--tilt": `${tilt.toFixed(2)}deg` })}>
        <div className={styles.post} />
        <div className={styles.beam}>
          <div className={styles.end} data-side="l">{pan(nw, "New")}</div>
          <div className={styles.end} data-side="r">{pan(old, "Old")}</div>
        </div>
      </div>
      <dl className={shell.stats}>
        <div><dt>Take-home, new</dt><dd>{inr((nw.gross - nw.total) / 12)}/mo</dd></div>
        <div><dt>Take-home, old</dt><dd>{inr((old.gross - old.total) / 12)}/mo</dd></div>
      </dl>
      {view.be != null && view.be > 0 && (
        <p className={shell.notice}>The old regime only wins if your deductions (beyond the standard deduction) reach about <b>{inr(view.be)}</b>. You&apos;ve entered {inr(oldDedNow)}.</p>
      )}
      {view.be === 0 && <p className={shell.notice}>The old regime is cheaper even without deductions at this income.</p>}
    </section>
  );
}

function SlabSection({ tx, secRef }: { tx: T; secRef: React.RefObject<HTMLElement | null> }) {
  const { s, set, view } = tx;
  const [which, setWhich] = useState<Regime>("new");
  const r = which === "new" ? view.nw : view.old;
  const end = axisEnd(r);
  const MAX = 5000000;
  return (
    <section ref={secRef} className={shell.sec} aria-labelledby="t4-slab-h">
      <div className={shell.head}>
        <p className={shell.kicker}>The staircase</p>
        <h2 id="t4-slab-h">Where your income lands.</h2>
        <p className={shell.lede}>Each step is a slab, as tall as its rate. Slide your salary and watch which steps fill.</p>
      </div>
      <div className={shell.panel}>
        <div className={styles.slabTop}>
          <div className={shell.seg} role="group" aria-label="Regime" data-right={which === "old" || undefined}>
            <span aria-hidden />
            <button type="button" aria-pressed={which === "new"} onClick={() => setWhich("new")}>New regime</button>
            <button type="button" aria-pressed={which === "old"} onClick={() => setWhich("old")}>Old regime</button>
          </div>
          <p className={styles.slabSum}>Taxable <b>{short(r.taxable)}</b> · slab tax <b>{short(r.slabTax)}</b>{r.rebate > 0 && <> · rebate −{short(r.rebate)}</>}</p>
        </div>
        <div className={styles.stairBox} style={vars({ "--inc": r.taxable / end })}>
          <Stairs r={r} end={end} label />
        </div>
        <label className={shell.lab} htmlFor="t4-slide">Salary <span className={shell.hint}>{inr(s.salary)}</span></label>
        <input id="t4-slide" className={shell.range} type="range" min={0} max={MAX} step={25000} value={Math.min(s.salary, MAX)}
          style={vars({ "--t": Math.min(s.salary, MAX) / MAX })} onChange={(e) => set({ salary: +e.target.value })} />
      </div>
    </section>
  );
}

function Breakdown({ r, title }: { r: RegimeResult; title: string }) {
  return (
    <div className={shell.scroll}>
      <table>
        <caption>{title}</caption>
        <tbody>
          <tr><td>Gross income</td><td>{inr(r.gross)}</td></tr>
          {r.deductions.map((d) => <tr key={d.label}><td>− {d.label}</td><td>{inr(d.amount)}</td></tr>)}
          <tr><td><b>Taxable income</b></td><td><b>{inr(r.taxable)}</b></td></tr>
          {r.slabs.map((l) => <tr key={l.from}><td>{slabLabel(l)} at {l.rate}%</td><td>{inr(l.tax)}</td></tr>)}
          {r.rebate > 0 && <tr><td>− Rebate (sec 87A / 157)</td><td>{inr(r.rebate)}</td></tr>}
          {r.surcharge > 0 && <tr><td>+ Surcharge</td><td>{inr(r.surcharge)}</td></tr>}
          <tr><td>+ Cess 4%</td><td>{inr(r.cess)}</td></tr>
          <tr><td><b>Total tax</b></td><td><b>{inr(r.total)}</b></td></tr>
        </tbody>
      </table>
    </div>
  );
}
