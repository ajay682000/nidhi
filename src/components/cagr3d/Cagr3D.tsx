"use client";

import { useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { MODES, pct, useCagr } from "@/components/cagr/useCagr";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { fmtYears } from "@/lib/cagr";
import shell from "@/components/three/shell3d.module.css";
import styles from "./cagr3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "The formula", d: "CAGR = (final ÷ start) ^ (1 ÷ years) − 1. It's the one steady rate that ends in the same place as the real, bumpy ride." },
  { t: "Total return isn't CAGR", d: "Doubling your money is a 100% total return, but over 10 years that's only about 7.2% a year." },
  { t: "One lump sum only", d: "CAGR assumes you put money in once. For SIPs or several deposits and withdrawals, use XIRR or the SIP calculator." },
  { t: "It hides the ride", d: "Two funds with the same CAGR can carry very different risk. Look at the worst year too." },
  { t: "Rule of 72", d: "72 ÷ the yearly rate is roughly how many years it takes to double. At 12%, about 6 years." },
  { t: "Real return", d: "What's left after inflation: the growth in what your money can actually buy." },
];

type C = ReturnType<typeof useCagr>;
/** Rounded so the server and the browser agree on the last digits of Math.pow. */
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/**
 * CAGR calculator for the 3D theme: its own UI. Scroll and the investment climbs a ramp of
 * yearly steps; the steady slope of that ramp is the CAGR. Further down, your investment races
 * an FD and inflation as three towers, and you can drag your tower to try another rate.
 * The maths and saved inputs come from useCagr, the same as every other theme.
 */
export default function Cagr3D() {
  const theme = useTheme();
  const motion = useMotion();
  const cg = useCagr();
  const { s, res } = cg;
  const on = theme === "3d";
  const path = res.ok && res.path.length > 1 ? res.path : [{ t: 0, v: 1 }, { t: 1, v: 1 }];
  const hi = Math.max(...path.map((p) => p.v));
  const n = path.length;

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const valEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const race = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.12, 0.68);
    el.style.setProperty("--y", y.toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const at = Math.round(y * (n - 1));
    if (at !== shown.current) {
      shown.current = at;
      if (yrEl.current) yrEl.current.textContent = Number.isInteger(path[at].t) ? String(path[at].t) : path[at].t.toFixed(1);
      if (valEl.current) valEl.current.textContent = inr(path[at].v);
    }
  }, on && motion);
  useQuiet([desk, race], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  const up = res.rate >= 0;

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the ramp ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="c4-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": 1, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.ramp}>
              {path.map((p, i) => (
                <span key={p.t} className={styles.stepCol} style={vars({ "--h": r4(p.v / hi), "--k": r4(i / Math.max(1, n - 1)), "--x": r4(p.t / Math.max(1e-6, path[n - 1].t)) })}>
                  <b>{short(p.v)}</b>
                </span>
              ))}
            </div>
            <p className={styles.ang}><span>{up ? "▲" : "▼"}</span> {res.ok ? pct(res.rate) : "—"} <small>a year</small></p>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> CAGR calculator</p>
              <h1 id="c4-title"><span>One steady slope</span><span className={shell.fx}>for a bumpy ride.</span></h1>
              <p className={shell.lede}>The yearly growth rate that takes an investment from where it started to where it ended. Or work backwards to a final value, or to the time it takes.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Work it out</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to climb</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{inr(res.start)} at the start</p>
              <p className={shell.count}>Year <span ref={yrEl}>0</span></p>
              <p className={shell.lede}>Worth <b ref={valEl}>{inr(res.start)}</b>. Every step is the same climb in percent.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              {res.ok ? (
                <>
                  <p className={shell.kicker}>{inr(res.start)} → {inr(res.end)} in {fmtYears(res.years)}</p>
                  <p className={`${shell.heroNum} ${shell.fx}`}>{pct(res.rate)}</p>
                  <p className={shell.lede}>a year, compounded. Your money grew <b>{res.multiple.toFixed(2)}×</b>.</p>
                </>
              ) : <p className={shell.lede}>{res.error}</p>}
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the numbers <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="c4-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>The terminal</p>
          <h2 id="c4-desk-h">What do you want to find?</h2>
        </div>
        <div className={shell.split}>
          <Controls cg={cg} />
          <Result cg={cg} />
        </div>
      </section>

      {res.ok && (
        <section ref={race} className={shell.sec} aria-labelledby="c4-race-h">
          <div className={shell.head}>
            <p className={shell.kicker}>The race</p>
            <h2 id="c4-race-h">{inr(res.start)}, three ways.</h2>
            <p className={shell.lede}>After {fmtYears(res.years)}: your investment against an FD at {s.fd}% and the inflation you need just to keep up. Drag your tower to try another rate.</p>
          </div>
          <Race cg={cg} />
        </section>
      )}

      {res.ok && res.path.length > 1 && (
        <details className={shell.table}>
          <summary>See every year as a table</summary>
          <div className={shell.scroll}>
            <table>
              <thead><tr><th>Year</th><th>Value</th><th>Gain that year</th><th>Total return</th></tr></thead>
              <tbody>
                {res.path.slice(1).map((p, i) => {
                  const prev = res.path[i].v;
                  return (
                    <tr key={p.t}>
                      <td>{Number.isInteger(p.t) ? p.t : fmtYears(p.t)}</td>
                      <td>{inr(p.v)}</td>
                      <td>{p.v >= prev ? "+" : "−"}{inr(Math.abs(p.v - prev))}</td>
                      <td>{pct(p.v / res.start - 1, 1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <section className={shell.sec} aria-labelledby="c4-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="c4-notes-h">Read the slope right.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>Past growth doesn&apos;t promise future returns. This is a calculation, not financial advice.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ cg }: { cg: C }) {
  const { s, set } = cg;
  const money = (v: string) => Math.max(0, +v || 0);
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={styles.modes} role="group" aria-label="What to work out">
        {MODES.map(([v, l, d]) => (
          <button key={v} type="button" aria-pressed={s.mode === v} onClick={() => set({ mode: v })}>
            <b>{l}</b><small>{d}</small>
          </button>
        ))}
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="c4-start">Starting value</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="c4-start" type="number" inputMode="numeric" min={0} step={1000} value={s.start} onChange={(e) => set({ start: money(e.target.value) })} />
        </div>
      </div>
      {s.mode !== "end" && (
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="c4-end">{s.mode === "time" ? "Target value" : "Final value"}</label>
          <div className={shell.money}>
            <span aria-hidden>₹</span>
            <input id="c4-end" type="number" inputMode="numeric" min={0} step={1000} value={s.end} onChange={(e) => set({ end: money(e.target.value) })} />
          </div>
        </div>
      )}
      {s.mode !== "rate" && (
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="c4-rate">Growth rate <span className={shell.hint}>CAGR, a year</span></label>
          <span className={shell.unit}>
            <input id="c4-rate" type="number" inputMode="decimal" min={-99} max={100} step={0.5} value={s.rate}
              onChange={(e) => set({ rate: clamp(+e.target.value || 0, -99, 100) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
      )}
      {s.mode !== "time" && (
        <div className={shell.field}>
          <span className={shell.lab}>Period</span>
          <div className={styles.two}>
            <span className={shell.unit}>
              <input aria-label="Years" type="number" inputMode="numeric" min={0} max={100} value={s.years}
                onChange={(e) => set({ years: Math.round(clamp(+e.target.value || 0, 0, 100)) })} />
              <span aria-hidden>years</span>
            </span>
            <span className={shell.unit}>
              <input aria-label="Months" type="number" inputMode="numeric" min={0} max={11} value={s.months}
                onChange={(e) => set({ months: Math.round(clamp(+e.target.value || 0, 0, 11)) })} />
              <span aria-hidden>months</span>
            </span>
          </div>
        </div>
      )}
      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="c4-fd">Compare: FD</label>
          <span className={shell.unit}>
            <input id="c4-fd" type="number" inputMode="decimal" min={0} max={20} step={0.25} value={s.fd} onChange={(e) => set({ fd: clamp(+e.target.value || 0, 0, 20) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="c4-inf">Inflation</label>
          <span className={shell.unit}>
            <input id="c4-inf" type="number" inputMode="decimal" min={0} max={20} step={0.5} value={s.inflation} onChange={(e) => set({ inflation: clamp(+e.target.value || 0, 0, 20) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
      </div>
      <ResetButton onReset={cg.reset} dirty={cg.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ cg }: { cg: C }) {
  const { s, res } = cg;
  if (!res.ok) return <section className={`${shell.panel} ${shell.sticky}`} aria-live="polite"><p className={shell.warn}>{res.error}</p></section>;
  const up = res.rate >= 0;
  const beatsInfl = res.rate > s.inflation / 100;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>{s.mode === "rate" ? "CAGR" : s.mode === "end" ? "Final value" : "Time needed"}</p>
        <p className={`${shell.big} ${styles.quote}`} data-down={!up || undefined}>
          {s.mode === "rate" ? <><span aria-hidden>{up ? "▲" : "▼"}</span>{Math.abs(res.rate * 100).toFixed(2)}%</> : s.mode === "end" ? inr(res.end) : fmtYears(res.years)}
        </p>
        <p className={shell.sub}>{inr(res.start)} → {inr(res.end)} over {fmtYears(res.years)}{s.mode !== "rate" ? ` at ${pct(res.rate)} a year` : ""}</p>
      </div>
      <dl className={shell.stats}>
        <div><dt>Total return</dt><dd data-pos={res.absolute >= 0 || undefined} data-neg={res.absolute < 0 || undefined}>{pct(res.absolute, 1)}</dd></div>
        <div><dt>Multiplied</dt><dd>{res.multiple.toFixed(2)}×</dd></div>
        <div><dt>Real CAGR</dt><dd data-pos={res.real >= 0 || undefined} data-neg={res.real < 0 || undefined}>{pct(res.real)}</dd></div>
        <div><dt>Doubles every</dt><dd>{res.doubling ? fmtYears(res.doubling) : "Never"}</dd></div>
      </dl>
      <p className={shell.notice}>
        {beatsInfl
          ? `It beat ${s.inflation}% inflation by ${((res.rate - s.inflation / 100) * 100).toFixed(2)} points a year${res.rate > s.fd / 100 ? ", and did better than an FD." : ", but an FD would have done better."}`
          : "It didn't keep up with inflation, so you lost buying power."}
      </p>
    </section>
  );
}

/** Three towers; yours has a handle. Dragging it changes the rate (or the final value, in CAGR mode). */
function Race({ cg }: { cg: C }) {
  const { s, set, res } = cg;
  const towers = [
    { k: "Yours", v: res.end, rate: res.rate, me: true },
    { k: `FD ${s.fd}%`, v: res.fdEnd, rate: s.fd / 100 },
    { k: `Inflation ${s.inflation}%`, v: res.inflEnd, rate: s.inflation / 100 },
  ];
  // a fixed scale from the two reference towers, so yours moves with the pointer
  const top = Math.max(res.fdEnd, res.inflEnd, res.start) * 2.2;
  const box = useRef<HTMLDivElement>(null);

  const setRate = (r: number) => {
    const rate = clamp(Math.round(r * 2) / 2, -50, 60);
    if (s.mode === "rate") set({ end: Math.round(res.start * Math.pow(1 + rate / 100, res.years)) });
    else set({ rate });
  };
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const h = box.current?.getBoundingClientRect().height || 300;
    const v0 = res.end;
    drag(e, (_dx, dy) => {
      const v = clamp(v0 - (dy / h) * top, res.start * 0.2, top);
      setRate((Math.pow(v / res.start, 1 / Math.max(res.years, 1e-6)) - 1) * 100);
    });
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const d = { ArrowUp: 0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowLeft: -0.5 }[e.key];
    if (d == null) return;
    e.preventDefault();
    setRate(res.rate * 100 + d);
  };

  return (
    <div ref={box} className={styles.race}>
      <div className={styles.lanes}>
        {towers.map((t) => (
          <div key={t.k} className={styles.lane} data-me={t.me || undefined} data-down={t.v < res.start || undefined}
            style={vars({ "--h": r4(Math.min(1, t.v / top)), "--s": r4(res.start / top) })}>
            <span className={styles.tower}><i /></span>
            <span className={styles.baseMark} aria-hidden />
            {t.me ? (
              <button type="button" className={styles.grip} onPointerDown={down} onKeyDown={key}
                aria-label={`Your growth rate, ${pct(res.rate)} a year. Use the arrow keys or drag to change it.`}>
                <b>{short(t.v)}</b><small>{pct(t.rate)}</small>
              </button>
            ) : (
              <p className={styles.cap}><b>{short(t.v)}</b><small>{pct(t.rate)}</small></p>
            )}
            <p className={styles.laneName}>{t.k}</p>
          </div>
        ))}
      </div>
      <p className={styles.startLbl}>Start line · {short(res.start)}</p>
    </div>
  );
}
