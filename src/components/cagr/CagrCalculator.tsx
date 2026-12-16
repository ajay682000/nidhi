"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./cagr.module.css";
import { inr, short } from "@/lib/ppf";
import { CAGR_DEFAULTS, calcCagr, fmtYears, type CagrInputs, type CagrMode } from "@/lib/cagr";

const KEY = "cagr-calc-v1";
const W = 640, H = 240, PAD = 8;

const pct = (f: number, d = 2) => `${f >= 0 ? "+" : "−"}${Math.abs(f * 100).toFixed(d)}%`;
const MODES: [CagrMode, string, string][] = [
  ["rate", "Find CAGR", "from start and end values"],
  ["end", "Find final value", "from a growth rate"],
  ["time", "Find time", "to reach a target"],
];

export default function CagrCalculator() {
  const [s, setS] = useState<CagrInputs>(CAGR_DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...CAGR_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<CagrInputs>) => setS((p) => ({ ...p, ...patch }));
  const res = useMemo(() => calcCagr(s), [s]);
  const up = res.rate >= 0;
  const money = (v: string) => Math.max(0, +v || 0);

  const chart = useMemo(() => {
    if (!res.ok || res.path.length < 2) return null;
    const vals = res.path.map((p) => p.v);
    const lo = Math.min(...vals, res.start), hi = Math.max(...vals);
    const span = hi - lo || 1;
    const x = (t: number) => PAD + (t / res.years) * (W - 2 * PAD);
    const y = (v: number) => H - PAD - ((v - lo) / span) * (H - 2 * PAD);
    const pts = res.path.map((p) => ({ ...p, x: x(p.t), y: y(p.v) }));
    const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    return { pts, line, area: `${line} L${pts[pts.length - 1].x},${H} L${pts[0].x},${H} Z`, base: y(res.start) };
  }, [res]);

  const compare = res.ok ? [
    { k: "Your investment", v: res.end, rate: res.rate, me: true },
    { k: `FD at ${s.fd}%`, v: res.fdEnd, rate: s.fd / 100 },
    { k: `Inflation at ${s.inflation}%`, v: res.inflEnd, rate: s.inflation / 100 },
  ] : [];
  const topCmp = Math.max(1, ...compare.map((c) => c.v));
  const beatsInfl = res.ok && res.rate > s.inflation / 100;

  const tape = res.ok ? [
    ["CAGR", pct(res.rate), up],
    ["REAL", pct(res.real), res.real >= 0],
    ["ABS", pct(res.absolute, 1), res.absolute >= 0],
    ["MULT", `${res.multiple.toFixed(2)}×`, res.multiple >= 1],
    ["FD", `${s.fd.toFixed(2)}%`, true],
    ["CPI", `${s.inflation.toFixed(2)}%`, false],
    ["2× IN", res.doubling ? `${res.doubling.toFixed(1)}Y` : "—", true],
  ] as [string, string, boolean][] : [];

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>CAGR<span className={styles.cursor} aria-hidden>_</span> calculator</h1>
          <p>The steady yearly growth rate that takes an investment from where it started to where it ended. Or work backwards to a final value, or to the time it takes.</p>
        </div>
        {tape.length > 0 && (
          <div className={styles.tape} aria-hidden>
            <div className={styles.tapeRun}>
              {[0, 1].map((k) => (
                <span key={k}>
                  {tape.map(([a, b, good]) => (
                    <span key={a} className={styles.tick}>{a} <b className={good ? styles.pos : styles.neg}>{b}</b></span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        )}
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.modes} role="group" aria-label="What to work out">
            {MODES.map(([v, l, d]) => (
              <button key={v} type="button" aria-pressed={s.mode === v} onClick={() => set({ mode: v })}>
                <b>{l}</b><small>{d}</small>
              </button>
            ))}
          </div>

          <div>
            <label className={styles.lab} htmlFor="cg-start">Starting value</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="cg-start" type="number" inputMode="numeric" min={0} step={1000} value={s.start}
                onChange={(e) => set({ start: money(e.target.value) })} />
            </div>
          </div>

          {s.mode !== "end" && (
            <div>
              <label className={styles.lab} htmlFor="cg-end">{s.mode === "time" ? "Target value" : "Final value"}</label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="cg-end" type="number" inputMode="numeric" min={0} step={1000} value={s.end}
                  onChange={(e) => set({ end: money(e.target.value) })} />
              </div>
            </div>
          )}

          {s.mode !== "rate" && (
            <div>
              <label className={styles.lab} htmlFor="cg-rate">Growth rate <span className={styles.hint}>CAGR, a year</span></label>
              <div className={styles.unit}>
                <input id="cg-rate" type="number" inputMode="decimal" min={-99} max={100} step={0.5} value={s.rate}
                  onChange={(e) => set({ rate: Math.max(-99, Math.min(100, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
          )}

          {s.mode !== "time" && (
            <div>
              <span className={styles.lab}>Period</span>
              <div className={styles.two}>
                <div className={styles.unit}>
                  <input aria-label="Years" type="number" inputMode="numeric" min={0} max={100} value={s.years}
                    onChange={(e) => set({ years: Math.max(0, Math.min(100, Math.round(+e.target.value || 0))) })} />
                  <span>years</span>
                </div>
                <div className={styles.unit}>
                  <input aria-label="Months" type="number" inputMode="numeric" min={0} max={11} value={s.months}
                    onChange={(e) => set({ months: Math.max(0, Math.min(11, Math.round(+e.target.value || 0))) })} />
                  <span>months</span>
                </div>
              </div>
            </div>
          )}

          <fieldset className={styles.cmpIn}>
            <legend>Compare with</legend>
            <div className={styles.two}>
              <div>
                <label className={styles.lab} htmlFor="cg-fd">FD rate</label>
                <div className={styles.unit}>
                  <input id="cg-fd" type="number" inputMode="decimal" min={0} max={20} step={0.25} value={s.fd}
                    onChange={(e) => set({ fd: Math.max(0, Math.min(20, +e.target.value || 0)) })} />
                  <span>%</span>
                </div>
              </div>
              <div>
                <label className={styles.lab} htmlFor="cg-inf">Inflation</label>
                <div className={styles.unit}>
                  <input id="cg-inf" type="number" inputMode="decimal" min={0} max={20} step={0.5} value={s.inflation}
                    onChange={(e) => set({ inflation: Math.max(0, Math.min(20, +e.target.value || 0)) })} />
                  <span>%</span>
                </div>
              </div>
            </div>
          </fieldset>
        </form>

        <section className={styles.quote} aria-live="polite">
          {!res.ok ? (
            <p className={styles.err}>{res.error}</p>
          ) : (
            <>
              <div className={styles.qHead}>
                <span>{s.mode === "rate" ? "CAGR" : s.mode === "end" ? "Final value" : "Time needed"}</span>
                <span>{fmtYears(res.years)}</span>
              </div>
              {s.mode === "rate" && (
                <div className={`${styles.big} ${up ? styles.pos : styles.neg}`}>
                  <span className={styles.arrow}>{up ? "▲" : "▼"}</span>{Math.abs(res.rate * 100).toFixed(2)}<small>%</small>
                </div>
              )}
              {s.mode === "end" && <div className={styles.big}>{inr(res.end)}</div>}
              {s.mode === "time" && <div className={styles.big}>{fmtYears(res.years)}</div>}
              <p className={styles.sub}>
                {inr(res.start)} → {inr(res.end)}
                {s.mode !== "rate" && <> at <b className={up ? styles.pos : styles.neg}>{pct(res.rate)}</b> a year</>}
              </p>

              <dl className={styles.stats}>
                <div><dt>Total return</dt><dd className={res.absolute >= 0 ? styles.pos : styles.neg}>{pct(res.absolute, 1)}</dd></div>
                <div><dt>Money multiplied</dt><dd>{res.multiple.toFixed(2)}×</dd></div>
                <div><dt>Real CAGR <small>after {s.inflation}% inflation</small></dt><dd className={res.real >= 0 ? styles.pos : styles.neg}>{pct(res.real)}</dd></div>
                <div><dt>Doubles every</dt><dd>{res.doubling ? fmtYears(res.doubling) : "Never"}</dd></div>
              </dl>

              <h3>{inr(res.start)} after {fmtYears(res.years)}</h3>
              <ul className={styles.cmp}>
                {compare.map((c) => (
                  <li key={c.k} className={c.me ? `${styles.me} ${up ? "" : styles.meDown}` : ""}>
                    <span>{c.k}</span>
                    <div className={styles.cTrack}><i style={{ width: (c.v / topCmp) * 100 + "%" }} /></div>
                    <b>{short(c.v)}</b>
                  </li>
                ))}
              </ul>
              <p className={styles.verdict}>
                {beatsInfl
                  ? `It beat inflation by ${((res.rate - s.inflation / 100) * 100).toFixed(2)} points a year${res.rate > s.fd / 100 ? ", and did better than an FD." : ", but an FD would have done better."}`
                  : "It didn't keep up with inflation, so you lost buying power."}
              </p>
            </>
          )}
        </section>
      </div>

      {chart && (
        <section className={`${styles.wrap} ${styles.chartSec}`}>
          <h2>Growth path</h2>
          <p className={styles.hint}>What a steady {pct(res.rate)} a year looks like. Real investments wobble around this line.</p>
          <div className={styles.chartBox}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={styles.chart} role="img"
              aria-label={`Value grows from ${short(res.start)} to ${short(res.end)} over ${fmtYears(res.years)}`}>
              <line x1="0" x2={W} y1={chart.base} y2={chart.base} className={styles.baseLine} vectorEffect="non-scaling-stroke" />
              <path d={chart.area} className={up ? styles.areaUp : styles.areaDown} />
              <path d={chart.line} fill="none" className={up ? styles.lineUp : styles.lineDown} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className={styles.axis}><span>Start · {short(res.start)}</span><span>{fmtYears(res.years)} · {short(res.end)}</span></div>

          <div className={styles.scroll}>
            <table className={styles.tbl}>
              <thead><tr><th>Year</th><th>Value</th><th>Gain that year</th><th>Total return</th></tr></thead>
              <tbody>
                {res.path.slice(1).map((p, i) => {
                  const prev = res.path[i].v;
                  return (
                    <tr key={p.t}>
                      <td>{Number.isInteger(p.t) ? p.t : fmtYears(p.t)}</td>
                      <td>{inr(p.v)}</td>
                      <td className={p.v >= prev ? styles.pos : styles.neg}>{p.v >= prev ? "+" : "−"}{inr(Math.abs(p.v - prev))}</td>
                      <td>{pct(p.v / res.start - 1, 1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>CAGR = (final ÷ start)<sup>1 ÷ years</sup> − 1.</b> It&apos;s the one steady rate that gives the same result as the real, bumpy ride.</li>
          <li><b>Total return vs CAGR:</b> doubling your money is a 100% total return, but over 10 years that&apos;s only about 7.2% a year.</li>
          <li><b>One lump sum only.</b> CAGR assumes you put money in once. For SIPs or several deposits and withdrawals, use XIRR, or the <Link href="/sip-calculator">SIP calculator</Link>.</li>
          <li><b>It hides the ups and downs.</b> Two funds with the same CAGR can have very different risk. Look at the worst year too.</li>
          <li><b>Rule of 72:</b> 72 ÷ the yearly rate is roughly how many years it takes to double. At 12%, about 6 years.</li>
          <li><b>Real return</b> is what&apos;s left after inflation. That&apos;s the growth in what your money can actually buy.</li>
        </ul>
      </section>
    </div>
  );
}
