"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { AMOUNTS, RETURNS, useSip } from "@/components/sip/useSip";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./sip3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const STEPS = [0, 5, 10, 15];
const NOTES = [
  { t: "Returns aren't guaranteed", d: "Mutual fund returns go up and down with the market. The rate here is a steady average for planning, not a promise." },
  { t: "The formula", d: "FV = P × ((1 + i)ⁿ − 1) ÷ i × (1 + i), with i the yearly return ÷ 12 and n the number of months. Each instalment counts from the start of its month." },
  { t: "Step-up", d: "Raising your SIP each year, often in line with your pay rise, has a big effect over long periods." },
  { t: "Tax on equity funds", d: "Gains held over a year are taxed at 12.5% above ₹1.25 lakh a year. Gains within a year are taxed at 20%. Debt fund gains are taxed at your slab." },
  { t: "Inflation", d: "The \"today's money\" figure shows the final value in current rupees, after inflation eats into what money buys." },
];

type S = ReturnType<typeof useSip>;

/**
 * SIP calculator for the 3D theme: its own UI. Scroll and a helix of yearly columns winds
 * up, each one taller as compounding takes over. The result is a field of bars you drag:
 * sideways for more years, up for a higher return. A staircase shows what a yearly step-up does.
 * The maths and saved inputs come from useSip, the same as every other theme.
 */
export default function Sip3D() {
  const theme = useTheme();
  const motion = useMotion();
  const sip = useSip();
  const { s, res } = sip;
  const on = theme === "3d";
  const n = res.rows.length;
  const step = Math.min(26, 320 / n);
  const top = res.value || 1;

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const invEl = useRef<HTMLElement>(null);
  const valEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const stair = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = 0.4 + rise(p, 0.12, 0.68) * (n - 0.4);
    el.style.setProperty("--y", y.toFixed(3));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const k = clamp(Math.ceil(y - 0.3), 1, n);
    if (k !== shown.current) {
      shown.current = k;
      const r = res.rows[k - 1];
      if (yrEl.current) yrEl.current.textContent = String(k);
      if (invEl.current) invEl.current.textContent = inr(r.invested);
      if (valEl.current) valEl.current.textContent = inr(r.value);
    }
  }, on && motion);
  useQuiet([desk, stair], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the helix winds up ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="s3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={vars({ "--step": step, "--arc": (step * Math.PI) / 180 * 0.8, ...(motion ? {} : { "--y": n, "--done": 1 }) })}>
          <div className={styles.helixWrap} aria-hidden>
            <div className={styles.helix}>
              {res.rows.map((r, k) => (
                <span key={r.year} className={styles.col} style={vars({ "--k": k, "--h": r.value / top, "--p": r.invested / r.value })}>
                  {(r.year % 5 === 0 || r.year === n) && <b>{short(r.value)}</b>}
                </span>
              ))}
              <i className={styles.base} />
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> SIP · mutual funds</p>
              <h1 id="s3-title"><span>Small every month.</span><span className={shell.fx}>Big in time.</span></h1>
              <p className={shell.lede}>Invest a fixed amount every month and let compounding do the climbing. Each column is a year of your SIP.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Plan my SIP</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to wind it up</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{inr(s.amt)} a month at {s.rate}%</p>
              <p className={shell.count}>Year <span ref={yrEl}>1</span></p>
              <p className={shell.lede}>You&apos;ve put in <b ref={invEl}>₹0</b>. It&apos;s worth <b ref={valEl} className={styles.mint}>₹0</b>. The green on top is growth you didn&apos;t pay for.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>After {s.years} {s.years === 1 ? "year" : "years"}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.value)}</p>
              <p className={shell.lede}>From {inr(res.invested)} invested: {res.invested ? (res.value / res.invested).toFixed(2) : 0}× your money. About {inr(res.real)} in today&apos;s money.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the plan <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="s3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your plan</p>
          <h2 id="s3-desk-h">Drag the future around.</h2>
        </div>
        <div className={shell.split}>
          <Controls sip={sip} />
          <Field sip={sip} />
        </div>
      </section>

      <Stairs sip={sip} sectionRef={stair} />

      <details className={shell.table}>
        <summary>See every year as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Year</th>{s.stepUp > 0 && <th>Monthly SIP</th>}<th>Invested</th><th>Returns</th><th>Value</th><th>In today&apos;s money</th></tr></thead>
            <tbody>
              {res.rows.map((r) => (
                <tr key={r.year}><td>{r.year}</td>{s.stepUp > 0 && <td>{inr(r.sip)}</td>}<td>{inr(r.invested)}</td><td>{inr(r.gains)}</td><td>{inr(r.value)}</td><td>{inr(r.real)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <section className={shell.sec} aria-labelledby="s3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="s3-notes-h">Before you start.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an illustration, not investment advice. Mutual fund investments are subject to market risks; past returns don&apos;t guarantee future ones.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ sip }: { sip: S }) {
  const { s, set } = sip;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="s3-amt">Monthly SIP</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="s3-amt" type="number" inputMode="numeric" min={0} step={500} value={s.amt} onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
        </div>
        <div className={shell.chips}>
          {AMOUNTS.map((v) => <button key={v} type="button" aria-pressed={s.amt === v} onClick={() => set({ amt: v })}>{short(v)}</button>)}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="s3-rate">Expected return <span className={shell.hint}>a year</span></label>
        <div className={styles.rangeRow}>
          <input type="range" className={shell.range} min={1} max={30} step={0.5} aria-label="Expected return slider" value={clamp(s.rate, 1, 30)}
            style={vars({ "--t": (clamp(s.rate, 1, 30) - 1) / 29 })} onChange={(e) => set({ rate: +e.target.value })} />
          <span className={shell.unit}>
            <input id="s3-rate" type="number" inputMode="decimal" min={0} max={50} step={0.5} value={s.rate} onChange={(e) => set({ rate: clamp(+e.target.value || 0, 0, 50) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
        <div className={shell.chips}>
          {RETURNS.map((r) => <button key={r.v} type="button" aria-pressed={s.rate === r.v} onClick={() => set({ rate: r.v })}>{r.label}</button>)}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="s3-years">Time period</label>
        <div className={styles.rangeRow}>
          <input type="range" className={shell.range} min={1} max={40} step={1} aria-label="Years slider" value={Math.min(40, s.years)}
            style={vars({ "--t": (Math.min(40, s.years) - 1) / 39 })} onChange={(e) => set({ years: +e.target.value })} />
          <span className={shell.unit}>
            <input id="s3-years" type="number" inputMode="numeric" min={1} max={50} value={s.years} onChange={(e) => set({ years: clamp(Math.round(+e.target.value) || 1, 1, 50) })} />
            <span aria-hidden>yrs</span>
          </span>
        </div>
      </div>
      <ResetButton onReset={sip.reset} dirty={sip.dirty} className={shell.reset} />
    </form>
  );
}

/** The result as a field of year bars. Drag sideways for more years, up for a higher return. */
function Field({ sip }: { sip: S }) {
  const { s, set, res } = sip;
  const [sel, setSel] = useState<number | null>(null);
  const top = res.value || 1;
  const row = sel != null ? res.rows[Math.min(sel, res.rows.length - 1)] : null;

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const y0 = s.years, r0 = s.rate;
    drag(e, (dx, dy) => {
      setSel(null);
      set({ years: clamp(Math.round(y0 + dx / 14), 1, 40), rate: clamp(Math.round((r0 - dy / 12) * 2) / 2, 1, 30) });
    });
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "ArrowRight" || k === "ArrowLeft") set({ years: clamp(s.years + (k === "ArrowRight" ? 1 : -1), 1, 50) });
    else if (k === "ArrowUp" || k === "ArrowDown") set({ rate: clamp(s.rate + (k === "ArrowUp" ? 0.5 : -0.5), 0, 50) });
    else return;
    e.preventDefault();
    setSel(null);
  };

  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div className={styles.headline} aria-live="polite">
        <div>
          <p className={shell.k}>Value after {s.years} {s.years === 1 ? "year" : "years"}</p>
          <p className={`${shell.big} ${shell.fx}`}>{inr(res.value)}</p>
          <p className={shell.sub}>About <b>{inr(res.real)}</b> in today&apos;s money at {s.inflation}% inflation</p>
        </div>
        <span className={styles.multi}><b>{res.invested ? (res.value / res.invested).toFixed(2) + "×" : "–"}</b>your money</span>
      </div>

      <div className={styles.field} role="group" tabIndex={0}
        aria-label={`${s.years} years at ${s.rate}%. Arrow keys: left and right change years, up and down change the return.`}
        onPointerDown={down} onKeyDown={key}>
        <span className={styles.axisY} aria-hidden>↑ {s.rate}%</span>
        <div className={styles.city} style={vars({ "--n": res.rows.length })}>
          {res.rows.map((r, k) => (
            <button key={r.year} type="button" tabIndex={-1} className={styles.bar} aria-label={`Year ${r.year}`} aria-pressed={sel === k}
              onPointerDown={(e) => e.stopPropagation()} onClick={() => setSel(sel === k ? null : k)}
              style={vars({ "--h": r.value / top, "--p": r.invested / r.value })}>
              <i />
            </button>
          ))}
        </div>
        <span className={styles.axisX} aria-hidden>{s.years} years →</span>
      </div>
      <p className={styles.fieldHint} aria-live="polite">
        {row
          ? <>Year {row.year}: invested {inr(row.invested)}, worth <b>{inr(row.value)}</b></>
          : "Drag the field: sideways for years, up and down for the return. Tap a bar to read it."}
      </p>

      <dl className={shell.stats}>
        <div><dt>You invest</dt><dd>{short(res.invested)}</dd></div>
        <div><dt>Estimated returns</dt><dd data-pos>{short(res.gains)}</dd></div>
      </dl>
    </section>
  );
}

/** A staircase of the monthly SIP each year: flat, and with a yearly step-up. */
function Stairs({ sip, sectionRef }: { sip: S; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { s, set, res, level } = sip;
  const last = res.rows[res.rows.length - 1].sip;
  const topSip = Math.max(s.amt, last) || 1;
  // show at most 20 steps so they stay legible
  const every = Math.ceil(res.rows.length / 20);
  const shownRows = res.rows.filter((_, k) => k % every === 0 || k === res.rows.length - 1);
  const realPct = res.value ? res.real / res.value : 1;

  return (
    <section ref={sectionRef} className={shell.sec} aria-labelledby="s3-stair-h">
      <div className={shell.head}>
        <p className={shell.kicker}>Step it up</p>
        <h2 id="s3-stair-h">Climb with your pay.</h2>
        <p>Raise your SIP a little every year, the way your salary rises. The gold steps are your monthly SIP each year; the ghost line is a flat {inr(s.amt)}.</p>
      </div>
      <div className={styles.stairGrid}>
        <div className={styles.stairStage} aria-hidden>
          <div className={styles.stairs} style={vars({ "--n": shownRows.length })}>
            {shownRows.map((r) => (
              <span key={r.year} className={styles.stair} style={vars({ "--h": r.sip / topSip, "--f": s.amt / topSip })}>
                <i />
              </span>
            ))}
          </div>
        </div>

        <div className={`${shell.panel} ${shell.form}`}>
          <div className={shell.field}>
            <label className={shell.lab} htmlFor="s3-step">Increase SIP every year by</label>
            <div className={styles.rangeRow}>
              <input type="range" className={shell.range} min={0} max={25} step={1} aria-label="Step-up slider" value={Math.min(25, s.stepUp)}
                style={vars({ "--t": Math.min(25, s.stepUp) / 25 })} onChange={(e) => set({ stepUp: +e.target.value })} />
              <span className={shell.unit}>
                <input id="s3-step" type="number" inputMode="decimal" min={0} max={50} step={1} value={s.stepUp} onChange={(e) => set({ stepUp: clamp(+e.target.value || 0, 0, 50) })} />
                <span aria-hidden>%</span>
              </span>
            </div>
            <div className={shell.chips}>
              {STEPS.map((v) => <button key={v} type="button" aria-pressed={s.stepUp === v} onClick={() => set({ stepUp: v })}>{v ? `${v}%` : "None"}</button>)}
            </div>
          </div>
          <div aria-live="polite" className={styles.stepOut}>
            {level
              ? <>Stepping up {s.stepUp}% a year adds <b>{inr(res.value - level.value)}</b> over a flat SIP, and your last year&apos;s SIP is {inr(last)} a month.</>
              : "With no step-up, you put in the same amount every month."}
          </div>

          <div className={styles.two}>
            <div className={shell.field}>
              <label className={shell.lab} htmlFor="s3-lump">Starting lump sum</label>
              <div className={shell.money}>
                <span aria-hidden>₹</span>
                <input id="s3-lump" type="number" inputMode="numeric" min={0} step={10000} value={s.lump} onChange={(e) => set({ lump: Math.max(0, +e.target.value || 0) })} />
              </div>
            </div>
            <div className={shell.field}>
              <label className={shell.lab} htmlFor="s3-inf">Inflation</label>
              <span className={shell.unit}>
                <input id="s3-inf" type="number" inputMode="decimal" min={0} max={20} step={0.5} value={s.inflation} onChange={(e) => set({ inflation: clamp(+e.target.value || 0, 0, 20) })} />
                <span aria-hidden>%</span>
              </span>
            </div>
          </div>

          <div className={styles.coins} aria-hidden>
            <span className={styles.coin} style={vars({ "--s": 1 })}><b>{short(res.value)}</b><small>then</small></span>
            <span className={styles.coin} data-real style={vars({ "--s": Math.sqrt(realPct) })}><b>{short(res.real)}</b><small>today</small></span>
          </div>
          <p className={shell.under}>Inflation shrinks the coin: {short(res.value)} in {s.years} years buys what {short(res.real)} buys today.</p>
        </div>
      </div>
    </section>
  );
}
