"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import ResetButton from "@/components/theme/ResetButton";
import type { RentBuyInputs } from "@/lib/rentbuy";
import { inr, short } from "@/lib/ppf";
import { useRentBuy, yrs } from "./useRentBuy";
import styles from "./rentbuy.module.css";

type Set = (p: Partial<RentBuyInputs>) => void;

/** A number box with a unit, clamped to [min, max]. */
function Pct({ id, label, hint, value, unit = "%", min = 0, max, step = 0.1, k, set }: {
  id: string; label: string; hint?: string; value: number; unit?: string; min?: number; max: number; step?: number; k: keyof RentBuyInputs; set: Set;
}) {
  return (
    <div>
      <label className={styles.lab} htmlFor={id}>{label} {hint && <span className={styles.hint}>{hint}</span>}</label>
      <div className={styles.unit}>
        <input id={id} type="number" inputMode="decimal" min={min} max={max} step={step} value={value}
          onChange={(e) => set({ [k]: Math.max(min, Math.min(max, +e.target.value || 0)) })} />
        <span>{unit}</span>
      </div>
    </div>
  );
}

/** A share as a CSS percentage, rounded so the server and browser agree. */
const pc = (v: number) => `${(v * 100).toFixed(3)}%`;

export default function RentBuyCalculator() {
  const { s, set, reset, dirty, res, verdict, breakLine } = useRentBuy();
  const top = Math.max(1, ...res.rows.map((r) => Math.max(r.buyNet, r.rentNet)));
  const finalTop = Math.max(1, res.buyNet, res.rentNet);
  const every = Math.max(1, Math.ceil(res.rows.length / 10));

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Rent vs buy <span>calculator</span></h1>
          <p>Compare buying a home with a loan against renting it and investing the difference, and see which leaves you with more after the years you plan to stay.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`} style={{ paddingTop: 32 }}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset className={styles.box}>
            <legend>Buying</legend>
            <div>
              <label className={styles.lab} htmlFor="rb-price">Home price</label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="rb-price" type="number" inputMode="numeric" min={0} step={100000} value={s.price}
                  onChange={(e) => set({ price: Math.max(0, +e.target.value || 0) })} />
              </div>
              <p className={styles.under}>{short(s.price)}</p>
            </div>
            <div>
              <label className={styles.lab} htmlFor="rb-down">Down payment <span className={styles.hint}>{inr((s.price * s.down) / 100)}</span></label>
              <div className={styles.inrow}>
                <input type="range" min={10} max={100} step={5} aria-label="Down payment slider" value={Math.min(100, Math.max(10, s.down))}
                  onChange={(e) => set({ down: +e.target.value })} />
                <div className={styles.unit}>
                  <input id="rb-down" type="number" inputMode="numeric" min={0} max={100} value={s.down}
                    onChange={(e) => set({ down: Math.max(0, Math.min(100, +e.target.value || 0)) })} />
                  <span>%</span>
                </div>
              </div>
            </div>
            <div className={styles.row2}>
              <Pct id="rb-rate" label="Loan rate" value={s.loanRate} max={20} step={0.05} k="loanRate" set={set} />
              <Pct id="rb-ten" label="Loan tenure" value={s.tenure} unit="years" min={1} max={30} step={1} k="tenure" set={set} />
            </div>
            <Pct id="rb-grow" label="Home price growth" hint="a year" value={s.growth} max={15} step={0.5} k="growth" set={set} />
          </fieldset>

          <fieldset className={styles.box}>
            <legend>Renting</legend>
            <div>
              <label className={styles.lab} htmlFor="rb-rent">Monthly rent <span className={styles.hint}>for a similar home</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="rb-rent" type="number" inputMode="numeric" min={0} step={500} value={s.rent}
                  onChange={(e) => set({ rent: Math.max(0, +e.target.value || 0) })} />
              </div>
              <p className={styles.under}>That&apos;s {res.rentToPrice.toFixed(1)}% of the price a year. Indian cities are usually 2 to 4%.</p>
            </div>
            <div className={styles.row2}>
              <Pct id="rb-hike" label="Rent rise" hint="a year" value={s.rentHike} max={15} step={0.5} k="rentHike" set={set} />
              <Pct id="rb-ret" label="Investment return" hint="a year" value={s.ret} max={20} step={0.5} k="ret" set={set} />
            </div>
          </fieldset>

          <div>
            <label className={styles.lab} htmlFor="rb-yrs">How long you&apos;ll stay</label>
            <div className={styles.inrow}>
              <input type="range" min={1} max={30} step={1} aria-label="Years slider" value={Math.min(30, s.years)}
                onChange={(e) => set({ years: +e.target.value })} />
              <div className={styles.unit}>
                <input id="rb-yrs" type="number" inputMode="numeric" min={1} max={40} value={s.years}
                  onChange={(e) => set({ years: Math.max(1, Math.min(40, Math.round(+e.target.value || 1))) })} />
                <span>years</span>
              </div>
            </div>
          </div>

          <details className={styles.box}>
            <summary>Other costs of owning</summary>
            <Pct id="rb-buy" label="Stamp duty & registration" hint="and other buying costs, of price" value={s.buyCost} max={15} step={0.5} k="buyCost" set={set} />
            <Pct id="rb-up" label="Maintenance & property tax" hint="of home value, a year" value={s.upkeep} max={5} step={0.1} k="upkeep" set={set} />
            <Pct id="rb-sell" label="Selling costs" hint="brokerage when you sell" value={s.sellCost} max={10} step={0.5} k="sellCost" set={set} />
          </details>
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter a home price and the rent for a similar home to compare.</p>
          ) : (
            <>
              <p className={styles.k}>{verdict.k}</p>
              <div className={styles.big}>{res.winner === "tie" ? "≈ Even" : short(Math.abs(res.gap))}</div>
              <p className={styles.sub}>{verdict.line} {breakLine}</p>

              <div className={styles.duel} role="img" aria-label={`Net worth after ${yrs(s.years)}: buying ${inr(res.buyNet)}, renting ${inr(res.rentNet)}`}>
                <div><span>Buy</span><span className={styles.dbar}><i className={styles.c1} style={{ width: pc(Math.max(0, res.buyNet) / finalTop) }} /></span><b>{short(res.buyNet)}</b></div>
                <div><span>Rent</span><span className={styles.dbar}><i className={styles.c2} style={{ width: pc(Math.max(0, res.rentNet) / finalTop) }} /></span><b>{short(res.rentNet)}</b></div>
              </div>

              <dl className={styles.grid}>
                <div><dt>Monthly EMI</dt><dd>{inr(res.emi)}</dd></div>
                <div><dt>Rent today</dt><dd>{inr(s.rent)}</dd></div>
                <div><dt>Paid up front to buy</dt><dd>{inr(res.upfront)} <small>invested if you rent</small></dd></div>
                <div><dt>First month, owning costs</dt><dd className={res.firstGap > 0 ? styles.neg : styles.pos}>{inr(Math.abs(res.firstGap))} <small>{res.firstGap > 0 ? "more than rent" : "less than rent"}</small></dd></div>
                <div><dt>Interest paid in {yrs(s.years)}</dt><dd>{inr(res.interestPaid)}</dd></div>
                <div><dt>Rent paid in {yrs(s.years)}</dt><dd>{inr(res.rentPaid)}</dd></div>
                <div data-wide><dt>Home value after {yrs(s.years)}</dt><dd>{inr(res.rows[res.rows.length - 1].value)} <small>with {inr(res.rows[res.rows.length - 1].balance)} still owed</small></dd></div>
              </dl>
            </>
          )}
        </section>
      </div>

      {res.valid && (
        <section className={`${styles.wrap} ${styles.chartSec}`} aria-labelledby="rb-chart-h">
          <h2 id="rb-chart-h">Your net worth, year by year</h2>
          <p>If you bought: the home less the loan and selling costs, plus anything invested. If you rented: your investments.</p>
          <div className={`${styles.chart} ${styles.pair}`} role="img" aria-label={breakLine}>
            {res.rows.map((r) => {
              const lab = r.year % every === 0 || r.year === res.rows.length;
              return (
                <div key={r.year} title={`Year ${r.year}: buy ${inr(r.buyNet)}, rent ${inr(r.rentNet)}`}>
                  {lab && <b style={{ bottom: `calc(${pc(Math.max(r.buyNet, r.rentNet, 0) / top)} + 4px)` }}>{short(Math.max(r.buyNet, r.rentNet))}</b>}
                  <i className={styles.c1} style={{ height: pc(Math.max(0, r.buyNet) / top) }} />
                  <i className={styles.c2} style={{ height: pc(Math.max(0, r.rentNet) / top) }} />
                  {lab && <small>{r.year}</small>}
                </div>
              );
            })}
          </div>
          <ul className={styles.legend}>
            <li><i className={styles.c1} /> Buy</li>
            <li><i className={styles.c2} /> Rent and invest</li>
          </ul>

          <details className={styles.table}>
            <summary>Year-by-year table</summary>
            <div className={styles.scroll}>
              <table>
                <thead><tr><th>Year</th><th>Home value</th><th>Loan left</th><th>EMI + upkeep</th><th>Rent</th><th>Buy: net worth</th><th>Rent: net worth</th></tr></thead>
                <tbody>
                  {res.rows.map((r) => (
                    <tr key={r.year} data-hi={r.year === res.breakEven || undefined}>
                      <td>{r.year}</td><td>{inr(r.value)}</td><td>{inr(r.balance)}</td><td>{inr(r.ownYear)}</td><td>{inr(r.rentYear)}</td>
                      <td className={r.buyNet >= r.rentNet ? styles.pos : ""}>{inr(r.buyNet)}</td>
                      <td className={r.rentNet > r.buyNet ? styles.pos : ""}>{inr(r.rentNet)}</td>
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
          <li><b>A fair race.</b> Both sides spend the same each month. Whoever pays less that month invests the difference at your investment return.</li>
          <li><b>Tax is left out.</b> Home loan interest (up to ₹2 lakh) and principal (in 80C) cut tax only in the old regime. Gains on a sold home and on investments are taxed too.</li>
          <li><b>Rent is usually cheap in India.</b> Rents are often 2 to 4% of the price a year, against loan rates of 8 to 9%, so buying tends to win only over long stays or with strong price growth.</li>
          <li><b>Not just money.</b> Owning brings security and freedom to change the home; renting brings flexibility to move for work and no big loan.</li>
          <li><b>Returns are not certain.</b> Try lower home growth or investment returns to see how sensitive the answer is.</li>
        </ul>
      </section>
    </div>
  );
}
