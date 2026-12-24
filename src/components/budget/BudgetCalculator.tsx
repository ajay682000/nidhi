"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import ResetButton from "@/components/theme/ResetButton";
import { EMERGENCY_MONTHS, NEEDS, RULES, WANTS, type ItemKey } from "@/lib/budget";
import { inr, short } from "@/lib/ppf";
import { GOAL_PRESETS, INCOME_PRESETS, pct, useBudget, versus, yrs } from "./useBudget";
import styles from "./budget.module.css";

/** A share as a CSS percentage, rounded so the server and browser agree. */
const pc = (v: number) => `${(v * 100).toFixed(3)}%`;
const FILL = { needs: styles.c1, wants: styles.c2, save: styles.c3 };

export default function BudgetCalculator() {
  const { s, set, reset, dirty, res, over, head, emergencyText, goalText, coveredText } = useBudget();
  const whole = Math.max(1, s.income, res.spend);
  const barTop = Math.max(0.01, ...res.buckets.map((b) => Math.max(b.share, b.targetShare)));
  const top = Math.max(1, res.value);
  const every = Math.max(1, Math.ceil(res.rows.length / 10));

  const money = (id: string, value: number, step: number, on: (v: number) => void) => (
    <div className={styles.money}>
      <span>₹</span>
      <input id={id} type="number" inputMode="numeric" min={0} step={step} value={value}
        onChange={(e) => on(Math.max(0, +e.target.value || 0))} />
    </div>
  );
  const items = (list: readonly { k: ItemKey; label: string }[]) => (
    <div className={styles.items}>
      {list.map((x) => (
        <div key={x.k}>
          <label htmlFor={`bg-${x.k}`}>{x.label}</label>
          {money(`bg-${x.k}`, s[x.k], 500, (v) => set({ [x.k]: v }))}
        </div>
      ))}
    </div>
  );

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Budget &amp; savings <span>calculator</span></h1>
          <p>Split your monthly income into needs, wants and savings, compare it with a simple target, and see what the money you keep grows to.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="bg-income">Monthly income <span className={styles.hint}>take-home, from every source</span></label>
            {money("bg-income", s.income, 1000, (income) => set({ income }))}
            <div className={styles.chips}>
              {INCOME_PRESETS.map((a) => <button key={a} type="button" aria-pressed={s.income === a} onClick={() => set({ income: a })}>{short(a)}</button>)}
            </div>
          </div>

          <fieldset className={styles.box}>
            <legend>Needs · {inr(res.needs)}</legend>
            {items(NEEDS)}
          </fieldset>
          <fieldset className={styles.box}>
            <legend>Wants · {inr(res.wants)}</legend>
            {items(WANTS)}
          </fieldset>
          <p className={styles.under}>Enter monthly amounts, and a twelfth of anything you pay once a year. Leave out SIPs, RDs and other investments: they count as savings.</p>

          <div>
            <span className={styles.lab} id="bg-rule">Target split <span className={styles.hint}>needs / wants / savings</span></span>
            <div className={styles.chips} role="group" aria-labelledby="bg-rule">
              {RULES.map((r) => <button key={r.id} type="button" aria-pressed={s.rule === r.id} onClick={() => set({ rule: r.id })}>{r.id}<small>{r.hint}</small></button>)}
            </div>
          </div>

          <fieldset className={styles.box}>
            <legend>Your savings</legend>
            <div>
              <label className={styles.lab} htmlFor="bg-saved">Already saved</label>
              {money("bg-saved", s.saved, 5000, (saved) => set({ saved }))}
            </div>
            <div>
              <label className={styles.lab} htmlFor="bg-goal">Savings goal</label>
              {money("bg-goal", s.goal, 50000, (goal) => set({ goal }))}
              <div className={styles.chips}>
                {GOAL_PRESETS.map((a) => <button key={a} type="button" aria-pressed={s.goal === a} onClick={() => set({ goal: a })}>{short(a)}</button>)}
              </div>
            </div>
            <div>
              <label className={styles.lab} htmlFor="bg-ret">Return on savings <span className={styles.hint}>a year</span></label>
              <div className={styles.inrow}>
                <input type="range" min={0} max={15} step={0.5} aria-label="Return slider" value={Math.min(15, s.ret)}
                  onChange={(e) => set({ ret: +e.target.value })} />
                <div className={styles.unit}>
                  <input id="bg-ret" type="number" inputMode="decimal" min={0} max={30} step={0.1} value={s.ret}
                    onChange={(e) => set({ ret: Math.max(0, Math.min(30, +e.target.value || 0)) })} />
                  <span>%</span>
                </div>
              </div>
            </div>
            <div>
              <label className={styles.lab} htmlFor="bg-yrs">Look ahead</label>
              <div className={styles.inrow}>
                <input type="range" min={1} max={40} step={1} aria-label="Years slider" value={s.years}
                  onChange={(e) => set({ years: +e.target.value })} />
                <div className={styles.unit}>
                  <input id="bg-yrs" type="number" inputMode="numeric" min={1} max={40} value={s.years}
                    onChange={(e) => set({ years: Math.max(1, Math.min(40, Math.round(+e.target.value || 1))) })} />
                  <span>years</span>
                </div>
              </div>
            </div>
          </fieldset>
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter your monthly income to see your budget.</p>
          ) : (
            <>
              <p className={styles.k}>{head.k}</p>
              <div className={`${styles.big} ${over ? styles.neg : ""}`}>{inr(head.v)}</div>
              <p className={styles.sub}>{head.line}</p>

              <div className={styles.split} role="img" aria-label={res.buckets.map((b) => `${b.label} ${pct(b.share)}`).join(", ")}>
                {res.buckets.map((b) => b.amount > 0 && <i key={b.id} className={FILL[b.id]} style={{ width: pc(b.amount / whole) }} />)}
              </div>

              <ul className={styles.buckets}>
                {res.buckets.map((b) => (
                  <li key={b.id}>
                    <div className={styles.brow}>
                      <b><i className={FILL[b.id]} /> {b.label}</b>
                      <span>{b.amount < 0 ? "−" : ""}{inr(Math.abs(b.amount))} <small>{pct(b.share)}</small></span>
                    </div>
                    <div className={styles.track} aria-hidden>
                      <i className={FILL[b.id]} style={{ width: pc(Math.max(0, b.share) / barTop) }} />
                      <em style={{ left: pc(b.targetShare / barTop) }} />
                    </div>
                    <p>Target {pct(b.targetShare)}, {inr(b.target)}: <span className={b.ok ? styles.pos : styles.neg}>{versus(b)}</span></p>
                  </li>
                ))}
              </ul>

              <dl className={styles.grid}>
                {!over && (
                  <>
                    <div><dt>Saved in a year</dt><dd>{inr(res.save * 12)}</dd></div>
                    <div><dt>Savings after {yrs(s.years)}</dt><dd>{inr(res.value)}</dd></div>
                  </>
                )}
                <div data-wide><dt>Emergency fund, {EMERGENCY_MONTHS} months of needs</dt><dd>{inr(res.emergency)} <small>{res.needs > 0 ? `${emergencyText} · ${coveredText}` : coveredText}</small></dd></div>
                <div data-wide><dt>Goal of {inr(s.goal)}</dt><dd>{goalText}</dd></div>
              </dl>
            </>
          )}
        </section>
      </div>

      {res.valid && !over && res.value > 0 && (
        <section className={`${styles.wrap} ${styles.chartSec}`} aria-labelledby="bg-chart-h">
          <h2 id="bg-chart-h">Your savings, year by year</h2>
          <p>{inr(s.saved)} to start, plus {inr(res.save)} at the end of each month, growing at {s.ret}% a year.</p>
          <div className={styles.chart} role="img" aria-label={`Grows from ${inr(s.saved)} to ${inr(res.value)} in ${yrs(s.years)}`}>
            {res.rows.map((r) => {
              const lab = r.year % every === 0 || r.year === res.rows.length;
              return (
                <div key={r.year} title={`Year ${r.year}: ${inr(r.value)}`}>
                  {lab && <b style={{ bottom: `calc(${pc(r.value / top)} + 4px)` }}>{short(r.value)}</b>}
                  <i className={styles.c2} style={{ height: pc(r.growth / top) }} />
                  <i className={styles.c3} style={{ height: pc(r.put / top) }} />
                  {lab && <small>{r.year}</small>}
                </div>
              );
            })}
          </div>
          <ul className={styles.legend}>
            <li><i className={styles.c3} /> What you put in</li>
            <li><i className={styles.c2} /> Growth</li>
          </ul>

          <details className={styles.table}>
            <summary>Year-by-year table</summary>
            <div className={styles.scroll}>
              <table>
                <thead><tr><th>Year</th><th>Put in so far</th><th>Growth so far</th><th>Savings</th></tr></thead>
                <tbody>
                  {res.rows.map((r) => (
                    <tr key={r.year} data-hi={r.year === res.rows.length || undefined}>
                      <td>{r.year}</td><td>{inr(r.put)}</td><td>{inr(r.growth)}</td><td>{inr(r.value)}</td>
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
          <li><b>50/30/20 is a guide, not a law.</b> In a city with high rent, needs can pass 50%. Pick the split you can keep to.</li>
          <li><b>Pay yourself first.</b> Move your savings out on salary day, with an auto-debit to an RD or SIP, and spend what is left.</li>
          <li><b>Emergency fund before anything else.</b> Keep about {EMERGENCY_MONTHS} months of needs where you can reach it quickly, like a savings account or a liquid fund.</li>
          <li><b>Costly debt comes first.</b> Credit card dues often cost over 36% a year, far more than any savings earn, so clear them before you invest.</li>
          <li><b>What this leaves out.</b> Your income, spending and return stay the same throughout, and tax on the return isn&apos;t counted.</li>
        </ul>
      </section>
    </div>
  );
}
