"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./sip.module.css";
import { inr, short } from "@/lib/ppf";
import { SIP_DEFAULTS, calcSip, type SipInputs } from "@/lib/sip";

const KEY = "sip-calc-v1";
const AMOUNTS = [1000, 5000, 10000, 25000, 50000];
const RETURNS = [
  { label: "Debt ~7%", v: 7 },
  { label: "Hybrid ~10%", v: 10 },
  { label: "Equity ~12%", v: 12 },
];
const W = 600, H = 240;

export default function SipCalculator() {
  const [s, setS] = useState<SipInputs>(SIP_DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...SIP_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<SipInputs>) => { setS((p) => ({ ...p, ...patch })); setPicked(null); };
  const res = useMemo(() => calcSip(s), [s]);
  const level = useMemo(() => (s.stepUp > 0 ? calcSip({ ...s, stepUp: 0 }) : null), [s]);

  // area chart geometry
  const chart = useMemo(() => {
    const top = res.value || 1;
    const pts = [{ x: 0, inv: s.lump, val: s.lump }, ...res.rows.map((r) => ({ x: r.year, inv: r.invested, val: r.value }))];
    const X = (x: number) => (x / res.rows.length) * W;
    const Y = (v: number) => H - (v / top) * (H - 8);
    const line = (k: "inv" | "val") => pts.map((p, i) => (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(p[k]).toFixed(1)).join(" ");
    const area = (k: "inv" | "val") => line(k) + ` L ${W} ${H} L 0 ${H} Z`;
    return { valArea: area("val"), invArea: area("inv"), valLine: line("val"), invLine: line("inv"), X, Y };
  }, [res, s.lump]);

  const pickedRow = picked != null ? res.rows[picked] : null;
  const gainPct = res.invested ? (res.gains / res.invested) * 100 : 0;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>SIP calculator</h1>
          <p>See what a monthly investment in mutual funds could grow to, with an optional yearly step-up, a starting lump sum, and the value in today&apos;s money.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.side} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.field}>
            <label className={styles.lab} htmlFor="sip-amt">Monthly SIP</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="sip-amt" type="number" inputMode="numeric" min={0} step={500} value={s.amt}
                onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {AMOUNTS.map((v) => (
                <button key={v} type="button" aria-pressed={s.amt === v} onClick={() => set({ amt: v })}>{short(v)}</button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.lab} htmlFor="sip-rate">Expected return <span className={styles.val}>{s.rate}% a year</span></label>
            <input type="range" min={1} max={30} step={0.5} aria-label="Expected return slider" value={Math.min(30, Math.max(1, s.rate))}
              onChange={(e) => set({ rate: +e.target.value })} />
            <div className={styles.unit} style={{ width: 120 }}>
              <input id="sip-rate" type="number" inputMode="decimal" min={0} max={50} step={0.5} value={s.rate}
                onChange={(e) => set({ rate: Math.max(0, Math.min(50, +e.target.value || 0)) })} />
              <span>%</span>
            </div>
            <div className={styles.chips}>
              {RETURNS.map((r) => (
                <button key={r.v} type="button" aria-pressed={s.rate === r.v} onClick={() => set({ rate: r.v })}>{r.label}</button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.lab} htmlFor="sip-years">Time period <span className={styles.val}>{s.years} {s.years === 1 ? "year" : "years"}</span></label>
            <input type="range" min={1} max={40} step={1} aria-label="Years slider" value={Math.min(40, s.years)}
              onChange={(e) => set({ years: +e.target.value })} />
            <div className={styles.unit} style={{ width: 120 }}>
              <input id="sip-years" type="number" inputMode="numeric" min={1} max={50} value={s.years}
                onChange={(e) => set({ years: Math.max(1, Math.min(50, Math.round(+e.target.value) || 1)) })} />
              <span>yrs</span>
            </div>
          </div>

          <details className={styles.extras} open={s.stepUp > 0 || s.lump > 0 || undefined}>
            <summary>Step-up, lump sum and inflation</summary>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="sip-step">Increase SIP every year by <span className={styles.hint}>step-up</span></label>
              <div className={styles.unit}>
                <input id="sip-step" type="number" inputMode="decimal" min={0} max={50} step={1} value={s.stepUp}
                  onChange={(e) => set({ stepUp: Math.max(0, Math.min(50, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="sip-lump">Starting lump sum <span className={styles.hint}>optional</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="sip-lump" type="number" inputMode="numeric" min={0} step={10000} value={s.lump}
                  onChange={(e) => set({ lump: Math.max(0, +e.target.value || 0) })} />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="sip-inf">Inflation <span className={styles.hint}>for today&apos;s value</span></label>
              <div className={styles.unit}>
                <input id="sip-inf" type="number" inputMode="decimal" min={0} max={20} step={0.5} value={s.inflation}
                  onChange={(e) => set({ inflation: Math.max(0, Math.min(20, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
          </details>
        </form>

        <section className={styles.results} aria-live="polite">
          <div className={styles.headline}>
            <div>
              <p className={styles.k}>Estimated value after {s.years} {s.years === 1 ? "year" : "years"}</p>
              <div className={styles.big}>{inr(res.value)}</div>
              <p className={styles.sub}>About <b>{inr(res.real)}</b> in today&apos;s money at {s.inflation}% inflation</p>
            </div>
            <div className={styles.multi}>
              <b>{res.invested ? (res.value / res.invested).toFixed(2) + "×" : "–"}</b>
              <span>your money</span>
            </div>
          </div>

          <dl className={styles.stats}>
            <div><dt>You invest</dt><dd>{short(res.invested)}</dd></div>
            <div className={styles.hl}><dt>Estimated returns</dt><dd>{short(res.gains)}</dd></div>
            <div><dt>Gain on investment</dt><dd>+{gainPct.toFixed(0)}%</dd></div>
            {s.stepUp > 0 && <div><dt>Last year&apos;s SIP</dt><dd>{inr(res.rows[res.rows.length - 1].sip)}/mo</dd></div>}
          </dl>

          {level && (
            <p className={styles.callout}>
              Stepping up by {s.stepUp}% a year adds <b>{inr(res.value - level.value)}</b> compared to a flat {inr(s.amt)} SIP ({short(level.value)}).
            </p>
          )}

          <div className={styles.chartCard}>
            <div className={styles.legend}>
              <span style={{ ["--c" as string]: "var(--inv)" }}>Invested</span>
              <span style={{ ["--c" as string]: "var(--sky)" }}>Value</span>
            </div>
            <div className={styles.chart}>
              <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Invested amount and estimated value over time">
                <defs>
                  <linearGradient id="sipVal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--sky)" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="var(--sky)" stopOpacity="0.05" />
                  </linearGradient>
                </defs>
                {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} className={styles.grid} />)}
                <path d={chart.valArea} fill="url(#sipVal)" />
                <path d={chart.invArea} className={styles.invArea} />
                <path d={chart.valLine} className={styles.valLine} />
                <path d={chart.invLine} className={styles.invLine} />
                {pickedRow && <line x1={chart.X(pickedRow.year)} x2={chart.X(pickedRow.year)} y1="0" y2={H} className={styles.cursor} />}
              </svg>
              <div className={styles.hits}>
                {res.rows.map((r, i) => (
                  <button key={r.year} type="button" aria-label={`Year ${r.year}`} onClick={() => setPicked(i)} onMouseEnter={() => setPicked(i)} />
                ))}
              </div>
            </div>
            <div className={styles.axis}><span>Start</span><span>Year {res.rows.length}</span></div>
            <p className={styles.tip}>
              {pickedRow
                ? <>Year {pickedRow.year}: invested {inr(pickedRow.invested)}, worth <b>{inr(pickedRow.value)}</b></>
                : "Hover or tap the chart to see any year."}
            </p>
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Year by year</h2>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th>{s.stepUp > 0 && <th>Monthly SIP</th>}<th>Invested</th><th>Returns</th><th>Value</th><th>In today&apos;s money</th></tr></thead>
            <tbody>
              {res.rows.map((r, i) => (
                <tr key={r.year} className={picked === i ? styles.on : ""} onClick={() => setPicked(i)}>
                  <td>{r.year}</td>{s.stepUp > 0 && <td>{inr(r.sip)}</td>}<td>{inr(r.invested)}</td><td>{inr(r.gains)}</td><td>{inr(r.value)}</td><td>{inr(r.real)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Returns aren&apos;t guaranteed.</b> Mutual fund returns go up and down with the market. The rate here is a steady average for planning, not a promise.</li>
          <li><b>Formula:</b> FV = P × ((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i), with i the yearly return ÷ 12 and n the number of months. Each instalment is counted at the start of the month.</li>
          <li><b>Step-up</b> raises your SIP each year, often in line with salary hikes. It has a big effect over long periods.</li>
          <li><b>Tax on equity funds:</b> gains held over a year are long-term and taxed at 12.5% above ₹1.25 lakh a year. Gains within a year are taxed at 20%. Debt fund gains are taxed at your slab.</li>
          <li><b>Inflation</b> eats into what money can buy. The &quot;today&apos;s money&quot; figure shows the final value in current rupees.</li>
        </ul>
        <small>This is an illustration, not investment advice. Mutual fund investments are subject to market risks; past returns don&apos;t guarantee future ones.</small>
      </section>
    </div>
  );
}
