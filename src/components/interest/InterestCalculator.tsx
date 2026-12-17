"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import ResetButton from "@/components/theme/ResetButton";
import { FREQS, fmtSpan, type Freq } from "@/lib/interest";
import { inr, short } from "@/lib/ppf";
import { RATE_PRESETS, pct, useInterest, yrsOf } from "./useInterest";
import styles from "./interest.module.css";

/** A share as a CSS percentage, rounded so the server and browser agree. */
const pc = (v: number) => `${(v * 100).toFixed(3)}%`;

export default function InterestCalculator() {
  const { s, set, reset, dirty, res, setMode, freq, ci, head } = useInterest();
  const top = Math.max(1, res.ciTotal, res.siTotal);
  const every = Math.max(1, Math.ceil(res.rows.length / 10));
  const yearTop = Math.max(1, ...res.rows.map((r) => s.principal + Math.max(r.ci, r.si)));

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Simple &amp; compound <span>interest</span></h1>
          <p>Work out the interest on a lump sum, and see how much more you earn when interest is added back and starts earning interest of its own.</p>
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.tabs} role="tablist" aria-label="Kind of interest">
          <button type="button" role="tab" aria-selected={!ci} onClick={() => setMode("si")}>
            <b>Simple interest</b><span>Interest on the principal only</span>
          </button>
          <button type="button" role="tab" aria-selected={ci} onClick={() => setMode("ci")}>
            <b>Compound interest</b><span>Interest on interest too</span>
          </button>
        </div>
      </div>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="ic-p">Principal <span className={styles.hint}>the amount you invest or lend</span></label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="ic-p" type="number" inputMode="numeric" min={0} step={1000} value={s.principal}
                onChange={(e) => set({ principal: Math.max(0, +e.target.value || 0) })} />
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="ic-r">Interest rate <span className={styles.hint}>a year</span></label>
            <div className={styles.inrow}>
              <input type="range" min={1} max={20} step={0.25} aria-label="Interest rate slider" value={Math.min(20, Math.max(1, s.rate))}
                onChange={(e) => set({ rate: +e.target.value })} />
              <div className={styles.unit}>
                <input id="ic-r" type="number" inputMode="decimal" min={0} max={50} step={0.05} value={s.rate}
                  onChange={(e) => set({ rate: Math.max(0, Math.min(50, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
            <div className={styles.chips}>
              {RATE_PRESETS.map((r) => <button key={r} type="button" aria-pressed={s.rate === r} onClick={() => set({ rate: r })}>{r}%</button>)}
            </div>
          </div>

          <div>
            <span className={styles.lab} id="ic-t">Time</span>
            <div className={styles.inrow} role="group" aria-labelledby="ic-t">
              <div className={styles.unit} style={{ flex: 1, width: "auto" }}>
                <input type="number" inputMode="numeric" min={0} max={50} aria-label="Years" value={s.years}
                  onChange={(e) => set({ years: Math.max(0, Math.min(50, Math.round(+e.target.value || 0))) })} />
                <span>years</span>
              </div>
              <div className={styles.unit} style={{ flex: 1, width: "auto" }}>
                <input type="number" inputMode="numeric" min={0} max={11} aria-label="Months" value={s.months}
                  onChange={(e) => set({ months: Math.max(0, Math.min(11, Math.round(+e.target.value || 0))) })} />
                <span>months</span>
              </div>
            </div>
            <input type="range" min={1} max={40} step={1} aria-label="Years slider" value={Math.min(40, Math.max(1, s.years))}
              onChange={(e) => set({ years: +e.target.value })} style={{ marginTop: 8 }} />
          </div>

          <div>
            <span className={styles.lab} id="ic-f">Compounded {ci ? "" : <span className={styles.hint}>for the comparison</span>}</span>
            <div className={styles.seg} role="group" aria-labelledby="ic-f">
              {FREQS.map((f) => (
                <button key={f.f} type="button" aria-pressed={s.freq === f.f} onClick={() => set({ freq: f.f as Freq })}>{f.label}</button>
              ))}
            </div>
            <p className={styles.under}>Banks compound FDs quarterly. Effective rate: {pct(res.eff)} a year.</p>
          </div>
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter a principal and a time to see the interest.</p>
          ) : (
            <>
              <p className={styles.k}>{ci ? `Compound interest, ${freq.short}` : "Simple interest"}</p>
              <div className={styles.big}>{inr(head.interest)}</div>
              <p className={styles.sub}>Total {inr(head.total)} after {fmtSpan(res.t)} at {s.rate}% a year.</p>

              <div className={styles.versus} role="img" aria-label={`Simple interest ${inr(res.si)}, compound interest ${inr(res.ci)}`}>
                <div data-on={!ci || undefined}>
                  <span>Simple<small>{inr(res.siTotal)}</small></span>
                  <div className={styles.vbar}>
                    <i className={styles.c1} style={{ width: pc(s.principal / top) }} />
                    <i className={styles.c2} style={{ width: pc(res.si / top) }} />
                  </div>
                </div>
                <div data-on={ci || undefined}>
                  <span>Compound<small>{inr(res.ciTotal)}</small></span>
                  <div className={styles.vbar}>
                    <i className={styles.c1} style={{ width: pc(s.principal / top) }} />
                    <i className={styles.c2} style={{ width: pc(res.si / top) }} />
                    <i className={styles.c3} style={{ width: pc(Math.max(0, res.extra) / top) }} />
                  </div>
                </div>
              </div>
              <ul className={styles.legend} style={{ marginTop: 12 }}>
                <li><i className={styles.c1} /> Principal</li>
                <li><i className={styles.c2} /> Interest on principal</li>
                <li><i className={styles.c3} /> Interest on interest</li>
              </ul>

              <dl className={styles.grid}>
                <div><dt>Principal</dt><dd>{inr(s.principal)}</dd></div>
                <div><dt>{ci ? "Simple interest would be" : "Compound interest would be"}</dt><dd>{inr(ci ? res.si : res.ci)}</dd></div>
                <div><dt>Compounding adds</dt><dd className={styles.pos}>{inr(res.extra)}</dd></div>
                <div><dt>Effective yearly rate</dt><dd>{pct(ci ? res.eff : s.rate / 100)}</dd></div>
                <div data-wide><dt>Money doubles in</dt><dd>{yrsOf(ci ? res.doubleCi : res.doubleSi)} <small>{ci ? `vs ${yrsOf(res.doubleSi)} with simple interest` : `vs ${yrsOf(res.doubleCi)} compounded ${freq.short}`}</small></dd></div>
              </dl>
            </>
          )}
        </section>
      </div>

      {res.valid && res.rows.length > 0 && (
        <section className={`${styles.wrap} ${styles.chartSec}`} aria-labelledby="ic-chart-h">
          <h2 id="ic-chart-h">How the gap grows</h2>
          <p>Your balance at the end of each year. The top slice is interest earned on interest, which only compounding gives you.</p>
          <div className={styles.chart} role="img" aria-label={`After ${fmtSpan(res.t)}: ${inr(res.siTotal)} with simple, ${inr(res.ciTotal)} with compound interest`}>
            {res.rows.map((r) => {
              const v = s.principal + (ci ? r.ci : r.si);
              const lab = r.year % every === 0 || r.year === res.rows.length;
              return (
                <div key={r.year} title={`Year ${r.year}: ${inr(v)}`}>
                  {lab && <b style={{ bottom: `calc(${pc(v / yearTop)} + 4px)` }}>{short(v)}</b>}
                  {ci && <i className={styles.c3} style={{ height: pc(Math.max(0, r.ci - r.si) / yearTop) }} />}
                  <i className={styles.c2} style={{ height: pc(r.si / yearTop) }} />
                  <i className={styles.c1} style={{ height: pc(s.principal / yearTop) }} />
                  {lab && <small>{r.t % 1 ? fmtSpan(r.t).replace(/ years?/, "y").replace(/ months?/, "m") : r.year}</small>}
                </div>
              );
            })}
          </div>
          <ul className={styles.legend}>
            <li><i className={styles.c1} /> Principal</li>
            <li><i className={styles.c2} /> Simple interest</li>
            {ci && <li><i className={styles.c3} /> Interest on interest</li>}
          </ul>

          <details className={styles.table}>
            <summary>Year-by-year table</summary>
            <div className={styles.scroll}>
              <table>
                <thead><tr><th>Year</th><th>Simple interest</th><th>Balance (simple)</th><th>Compound interest</th><th>Balance (compound)</th><th>Difference</th></tr></thead>
                <tbody>
                  {res.rows.map((r) => (
                    <tr key={r.year} data-hi={r.year === res.rows.length || undefined}>
                      <td>{r.t % 1 ? fmtSpan(r.t) : r.year}</td><td>{inr(r.si)}</td><td>{inr(s.principal + r.si)}</td>
                      <td>{inr(r.ci)}</td><td>{inr(s.principal + r.ci)}</td><td>{inr(r.ci - r.si)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Simple interest</b> is P × R × T ÷ 100. It&apos;s used for most car and personal loan quotes (flat rates), some bonds, and interest paid out to you rather than added back.</li>
          <li><b>Compound interest</b> is P × (1 + R ÷ n)<sup>n × T</sup> − P. Fixed deposits, PPF, savings accounts and home loans all compound.</li>
          <li><b>More often is better</b> when you earn, worse when you borrow. Quarterly compounding turns 8% into about 8.24% a year.</li>
          <li><b>Rule of 72:</b> divide 72 by the rate to estimate the years to double your money with compounding. At 8%, about 9 years.</li>
          <li><b>Tax</b> on interest is due every year at your slab rate, even when it&apos;s added back rather than paid out.</li>
        </ul>
      </section>
    </div>
  );
}
