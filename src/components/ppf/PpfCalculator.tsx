"use client";

import styles from "./ppf.module.css";
import { MONTHS, inr, iso, short } from "@/lib/ppf";
import { PRESETS, usePpf } from "./usePpf";
import ResetButton from "@/components/theme/ResetButton";

export default function PpfCalculator() {
  const {
    s, set, reset, dirty, setExtra, dated, view, rows, inv, mat, bars, picked, setPicked, pickedRow,
    switchMode, setOpen, setMatMode, setYrs, setRate, addExtra, removeExtra,
  } = usePpf();

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <h1>PPF calculator</h1>
          <p>See what your Public Provident Fund grows to. Interest is worked out monthly on the balance and credited once a year, the way the scheme actually does it.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <span className={styles.lab}>How often you deposit</span>
            <div className={styles.seg} role="group" aria-label="Deposit frequency">
              <button type="button" aria-pressed={s.mode === "y"} onClick={() => switchMode("y")}>Once a year</button>
              <button type="button" aria-pressed={s.mode === "m"} onClick={() => switchMode("m")}>Every month</button>
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="amt">
              {s.mode === "y" ? "Yearly deposit" : "Monthly deposit"}{" "}
              <span className={styles.hint}>{s.mode === "y" ? "₹500 to ₹1,50,000" : "up to ₹12,500"}</span>
            </label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="amt" type="number" inputMode="numeric" min={0} step={500} value={s.amt}
                onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {PRESETS[s.mode].map((v) => (
                <button key={v} type="button" onClick={() => set({ amt: v })}>{short(v)}{s.mode === "m" ? "/mo" : "/yr"}</button>
              ))}
            </div>
            <div className={styles.warn}>{view.warn}</div>
          </div>

          <div>
            <span className={styles.lab}>Extra deposits <span className={styles.hint}>one-time top-ups on top of the regular amount</span></span>
            {s.extras.map((e) => (
              <div key={e.id}>
                <div className={`${styles.ex} ${dated ? "" : styles.ym}`}>
                  {dated ? (
                    <input type="date" aria-label="Date of extra deposit" value={e.d || ""}
                      onChange={(ev) => setExtra(e.id, { d: ev.target.value })} />
                  ) : (
                    <>
                      <input type="number" inputMode="numeric" min={1} max={50} aria-label="Year number" value={+e.y || 1}
                        onChange={(ev) => setExtra(e.id, { y: +ev.target.value || 0 })} />
                      <select aria-label="Month" value={+e.m || 0} onChange={(ev) => setExtra(e.id, { m: +ev.target.value })}>
                        {MONTHS.map((n, i) => <option key={n} value={i}>{n}</option>)}
                      </select>
                    </>
                  )}
                  <div className={styles.money}>
                    <span>₹</span>
                    <input type="number" inputMode="numeric" min={0} step={500} aria-label="Extra amount" value={+e.amt || 0}
                      onChange={(ev) => setExtra(e.id, { amt: +ev.target.value || 0 })} />
                  </div>
                  <button type="button" className={styles.del} aria-label="Remove"
                    onClick={() => removeExtra(e.id)}>×</button>
                </div>
                <p className={`${styles.exh} ${view.exStatus[e.id]?.bad ? styles.bad : ""}`}>
                  {view.exStatus[e.id]?.t || (dated ? "" : `Year ${+e.y || 1}`)}
                </p>
              </div>
            ))}
            <button type="button" className={styles.add} onClick={addExtra}>+ Add extra deposit</button>
          </div>

          <div>
            <label className={styles.lab} htmlFor="rate">Interest rate <span className={styles.hint}>% a year</span></label>
            <div className={styles.inrow}>
              <input type="range" min={5} max={10} step={0.05} aria-label="Interest rate slider" value={s.rate}
                onChange={(e) => setRate(+e.target.value)} />
              <input id="rate" className={styles.narrow} type="number" inputMode="decimal" step={0.05} min={1} max={15} value={s.rate}
                onChange={(e) => setRate(+e.target.value)} />
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="od">Opening date <span className={styles.hint}>optional</span></label>
            <div className={styles.inrow}>
              <input id="od" type="date" value={s.open} onChange={(e) => setOpen(e.target.value)} />
              <button type="button" className={styles.clr} aria-label="Clear opening date" onClick={() => setOpen("")}>Clear</button>
            </div>
          </div>

          <div>
            <span className={styles.lab}>Maturity date</span>
            <div className={styles.seg} role="group" aria-label="How maturity is set">
              <button type="button" aria-pressed={s.matMode === "tenure"} onClick={() => setMatMode("tenure")}>From tenure</button>
              <button type="button" aria-pressed={s.matMode === "manual"} onClick={() => setMatMode("manual")}>Enter date</button>
            </div>
          </div>

          {s.matMode === "tenure" && (
            <div>
              <label className={styles.lab} htmlFor="yrs">Tenure <span className={styles.hint}>15 years, then extend in 5-year blocks</span></label>
              <div className={styles.inrow}>
                <input type="range" min={15} max={50} step={5} aria-label="Tenure slider" value={s.yrs}
                  onChange={(e) => setYrs(+e.target.value)} />
                <input id="yrs" className={styles.narrow} type="number" inputMode="numeric" min={15} max={50} step={5} value={s.yrs}
                  onChange={(e) => setYrs(+e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label className={styles.lab} htmlFor="md">Maturity date</label>
            <input id="md" type="date" readOnly={s.matMode === "tenure"}
              value={s.matMode === "tenure" ? (view.md ? iso(view.md) : "") : s.mat}
              onChange={(e) => { if (s.matMode === "manual") set({ mat: e.target.value }); }} />
            <div className={`${styles.hint} ${view.bad ? styles.bad : ""}`} style={{ marginTop: 6 }}>{view.hint}</div>
            <label className={styles.chk} style={{ opacity: view.extOn ? 1 : 0.5 }}>
              <input type="checkbox" checked={s.ext} disabled={!view.extOn} onChange={(e) => set({ ext: e.target.checked })} />
              Keep depositing during extensions
            </label>
          </div>

          <p className={styles.note}>Deposits are assumed to be made by the 5th, so they earn interest for that month.</p>
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          <p className={styles.k}>{view.head}</p>
          <div className={styles.big}>{inr(mat)}</div>
          <div className={styles.trio}>
            <div><span className={styles.k}>You invest</span><b>{short(inv)}</b></div>
            <div><span className={styles.k}>Interest earned</span><b>{short(mat - inv)}</b></div>
            <div><span className={styles.k}>Money multiplied</span><b>{inv ? (mat / inv).toFixed(2) + "×" : "–"}</b></div>
          </div>
          <div className={styles.split}><i style={{ width: (mat ? (inv / mat) * 100 : 0) + "%" }} /></div>
          <div className={styles.key}>
            <span style={{ ["--c" as string]: "var(--teal)" }}>Your deposits</span>
            <span style={{ ["--c" as string]: "var(--int)" }}>Interest (tax-free)</span>
          </div>
          <div className={styles.chart}>
            <div className={styles.bars} role="img" aria-label="Balance at the end of each year">
              {bars.map((b, i) => (
                <div key={b.label} onClick={() => setPicked(i)}>
                  <s style={{ height: b.int + "%" }} />
                  <u style={{ height: b.dep + "%" }} />
                </div>
              ))}
            </div>
            <div className={styles.axis}><span>{rows[0]?.label}</span><span>{rows[rows.length - 1]?.label}</span></div>
            <div className={styles.tip}>
              {pickedRow ? `${pickedRow.label}: balance ${inr(pickedRow.bal)}, interest that year ${inr(pickedRow.interest)}` : "Tap a bar to see that year."}
            </div>
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Year by year</h2>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Opening</th><th>Deposited</th><th>Interest</th><th>Closing</th></tr></thead>
            <tbody>
              {rows.map((o, i) => (
                <tr key={o.label} className={`${o.ext ? styles.extRow : ""} ${picked === i ? styles.on : ""}`}>
                  <td>{o.label}</td><td>{inr(o.open)}</td><td>{inr(o.yd)}</td><td>{inr(o.interest)}</td><td>{inr(o.bal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Current rate is 7.1%</b> for October–December 2026. It has stayed at 7.1% since April 2020. The rate for January–March 2027 is due around 31 December.</li>
          <li><b>Limits:</b> at least ₹500 and at most ₹1,50,000 in a financial year, in up to 12 deposits.</li>
          <li><b>Deposit by the 5th.</b> Interest for a month is paid on the lowest balance between the 5th and the month&apos;s end, so a lump sum by 5 April earns the most.</li>
          <li><b>Tax:</b> deposits qualify for Section 80C under the old regime, and interest and maturity amount are tax-free (EEE).</li>
          <li><b>Extensions:</b> after 15 years you can extend in 5-year blocks, with or without fresh deposits.</li>
        </ul>
        <small>This is an estimate. The government reviews the rate every quarter, so the real maturity amount can differ. Without an opening date it counts one deposit a year for each year of tenure. With an opening date it works month by month: the account matures on 1 April after 15 full financial years following the year you open it, a deposit made after the 5th earns nothing for that month, and interest is credited every 31 March and on the maturity date.</small>
      </section>
    </div>
  );
}
