"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import ResetButton from "@/components/theme/ResetButton";
import { RATE_PRESETS } from "@/lib/inflation";
import { inr, short } from "@/lib/ppf";
import { AMOUNT_PRESETS, YEAR_PRESETS, pct, useInflation, yrs } from "./useInflation";
import styles from "./inflation.module.css";

/** A share as a CSS percentage, rounded so the server and browser agree. */
const pc = (v: number) => `${(v * 100).toFixed(3)}%`;

export default function InflationCalculator() {
  const { s, set, reset, dirty, res, setMode, head } = useInflation();
  const cost = s.mode === "cost";
  const top = Math.max(1, ...res.rows.map((r) => (cost ? r.cost : s.amount)));
  const every = Math.max(1, Math.ceil(res.rows.length / 10));
  const power = 1 / res.factor; // share of buying power left

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Inflation <span>calculator</span></h1>
          <p>See what today&apos;s prices will grow to, or what a sum in the future is really worth in today&apos;s money, as prices rise each year.</p>
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.tabs} role="tablist" aria-label="What do you want to know">
          <button type="button" role="tab" aria-selected={cost} onClick={() => setMode("cost")}>
            <b>Future cost</b><span>What will this cost later?</span>
          </button>
          <button type="button" role="tab" aria-selected={!cost} onClick={() => setMode("worth")}>
            <b>Today&apos;s value</b><span>What is a future sum worth now?</span>
          </button>
        </div>
      </div>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="in-amt">
              {cost ? "What it costs today" : "Amount in the future"} <span className={styles.hint}>{cost ? "a price, a fee, your monthly spend" : "a maturity value, a corpus, a salary"}</span>
            </label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="in-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amount}
                onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {AMOUNT_PRESETS.map((a) => <button key={a} type="button" aria-pressed={s.amount === a} onClick={() => set({ amount: a })}>{short(a)}</button>)}
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="in-rate">Inflation rate <span className={styles.hint}>a year</span></label>
            <div className={styles.inrow}>
              <input type="range" min={0} max={15} step={0.5} aria-label="Inflation rate slider" value={Math.min(15, s.rate)}
                onChange={(e) => set({ rate: +e.target.value })} />
              <div className={styles.unit}>
                <input id="in-rate" type="number" inputMode="decimal" min={0} max={30} step={0.1} value={s.rate}
                  onChange={(e) => set({ rate: Math.max(0, Math.min(30, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
            <div className={styles.chips}>
              {RATE_PRESETS.map((p) => <button key={p.rate} type="button" aria-pressed={s.rate === p.rate} onClick={() => set({ rate: p.rate })}>{p.label}<small>{p.hint}</small></button>)}
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="in-yrs">Years from now</label>
            <div className={styles.inrow}>
              <input type="range" min={1} max={50} step={1} aria-label="Years slider" value={Math.min(50, Math.max(1, s.years))}
                onChange={(e) => set({ years: +e.target.value })} />
              <div className={styles.unit}>
                <input id="in-yrs" type="number" inputMode="numeric" min={1} max={60} step={1} value={s.years}
                  onChange={(e) => set({ years: Math.max(0, Math.min(60, Math.round(+e.target.value || 0))) })} />
                <span>years</span>
              </div>
            </div>
            <div className={styles.chips}>
              {YEAR_PRESETS.map((y) => <button key={y} type="button" aria-pressed={s.years === y} onClick={() => set({ years: y })}>{yrs(y)}</button>)}
            </div>
          </div>
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter an amount and the number of years to see the effect of inflation.</p>
          ) : (
            <>
              <p className={styles.k}>{head.k}</p>
              <div className={styles.big}>{inr(head.v)}</div>
              <p className={styles.sub}>{head.line}, at {s.rate}% inflation a year.</p>

              <div className={styles.power}>
                <div className={styles.note} role="img" aria-label={`${inr(s.amount)} buys ${pct(power)} of what it does today`}>
                  <span className={styles.noteIn} style={{ ["--s" as string]: Math.sqrt(power).toFixed(4) }}>₹</span>
                </div>
                <p>
                  {cost
                    ? <>In {yrs(s.years)}, {inr(s.amount)} will buy only <b>{pct(power)}</b> of what it buys today. To keep up, it has to grow to <b>{inr(res.future)}</b>.</>
                    : <>{inr(s.amount)} received in {yrs(s.years)} buys what <b>{inr(res.today)}</b> buys today: <b>{pct(power)}</b> of its face value.</>}
                </p>
              </div>

              <dl className={styles.grid}>
                {cost ? (
                  <>
                    <div><dt>Today</dt><dd>{inr(s.amount)}</dd></div>
                    <div><dt>In {yrs(s.years)}</dt><dd>{inr(res.future)}</dd></div>
                    <div><dt>Extra you&apos;ll pay</dt><dd className={styles.neg}>{inr(res.change)}</dd></div>
                    <div><dt>Price rise</dt><dd>{pct(res.factor - 1)}</dd></div>
                  </>
                ) : (
                  <>
                    <div><dt>Face value</dt><dd>{inr(s.amount)}</dd></div>
                    <div><dt>In today&apos;s money</dt><dd>{inr(res.today)}</dd></div>
                    <div><dt>Value lost to inflation</dt><dd className={styles.neg}>{inr(res.change)}</dd></div>
                    <div><dt>Buying power lost</dt><dd>{pct(res.lostPct)}</dd></div>
                  </>
                )}
                <div data-wide><dt>Prices double every</dt><dd>{res.doubling ? `${res.doubling.toFixed(1)} years` : "never, at 0%"} <small>at {s.rate}% a year</small></dd></div>
              </dl>
            </>
          )}
        </section>
      </div>

      {res.valid && (
        <section className={`${styles.wrap} ${styles.chartSec}`} aria-labelledby="in-chart-h">
          <h2 id="in-chart-h">{cost ? "The price, year by year" : "Its worth in today's money, year by year"}</h2>
          <p>{cost ? `What ${inr(s.amount)} of today's spending costs at the end of each year.` : `What ${inr(s.amount)} would be worth today if you received it at the end of each year.`}</p>
          <div className={styles.chart} role="img" aria-label={cost ? `Rises from ${inr(s.amount)} to ${inr(res.future)}` : `Falls from ${inr(s.amount)} to ${inr(res.today)}`}>
            {res.rows.map((r) => {
              const v = cost ? r.cost : r.worth;
              const lab = r.year % every === 0 || r.year === res.rows.length;
              return (
                <div key={r.year} title={`Year ${r.year}: ${inr(v)}`}>
                  {lab && <b style={{ bottom: `calc(${pc(v / top)} + 4px)` }}>{short(v)}</b>}
                  {cost && <i className={styles.c1} style={{ height: pc((v - s.amount) / top) }} />}
                  <i className={cost ? styles.c2 : styles.c1} style={{ height: pc((cost ? s.amount : v) / top) }} />
                  {lab && <small>{r.year}</small>}
                </div>
              );
            })}
          </div>
          <ul className={styles.legend}>
            {cost
              ? <><li><i className={styles.c2} /> Today&apos;s price</li><li><i className={styles.c1} /> Added by inflation</li></>
              : <li><i className={styles.c1} /> Worth in today&apos;s money</li>}
          </ul>

          <details className={styles.table}>
            <summary>Year-by-year table</summary>
            <div className={styles.scroll}>
              <table>
                <thead><tr><th>Year</th><th>Cost of {short(s.amount)} today</th><th>Worth today of {short(s.amount)} then</th><th>Buying power left</th></tr></thead>
                <tbody>
                  {res.rows.map((r) => (
                    <tr key={r.year} data-hi={r.year === res.rows.length || undefined}>
                      <td>{r.year}</td><td>{inr(r.cost)}</td><td>{inr(r.worth)}</td><td>{pct(r.worth / s.amount, 1)}</td>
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
          <li><b>Inflation compounds.</b> At 6% a year prices don&apos;t rise 60% in ten years but about 79%, because each year&apos;s rise is on top of the last.</li>
          <li><b>Your own inflation differs.</b> The RBI aims for 4% retail (CPI) inflation, but school fees, health care and rents often rise 8 to 12% a year.</li>
          <li><b>Real return</b> is what your money earns above inflation. A 7% FD with 6% inflation grows your buying power by under 1% a year, and less after tax.</li>
          <li><b>Plan in future rupees.</b> For goals years away, like a child&apos;s education or retirement, grow today&apos;s cost by inflation first, then work out how much to invest.</li>
        </ul>
      </section>
    </div>
  );
}
