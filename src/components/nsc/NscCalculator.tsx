"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./nsc.module.css";
import { fmtDate, inr, iso, parseDate, short } from "@/lib/ppf";
import { addMonths } from "@/lib/fd";
import { LIMIT_80C, NSC_DEFAULTS, NSC_MIN, NSC_RATE, NSC_TERM, calcNsc, type NscInputs } from "@/lib/nsc";

const KEY = "nsc-calc-v1";
const FALLBACK_TODAY = new Date(2026, 0, 1); // replaced by the real date after hydration
const PRESETS = [10000, 50000, 100000, 150000, 500000];
const SLABS = [0, 5, 10, 15, 20, 25, 30];

export default function NscCalculator() {
  const [s, setS] = useState<NscInputs>(NSC_DEFAULTS);
  const [today, setToday] = useState<Date>(FALLBACK_TODAY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = new Date();
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...NSC_DEFAULTS, ...v });
    } catch {}
    setToday(new Date(t.getFullYear(), t.getMonth(), t.getDate()));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<NscInputs>) => setS((p) => ({ ...p, ...patch }));
  const res = useMemo(() => calcNsc(s), [s]);
  const bought = parseDate(s.purchase) || today;
  const matures = addMonths(bought, NSC_TERM * 12);
  const top = res.maturity || 1;
  const better = res.oldRegime.net >= res.newRegime.net ? "old" : "new";

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <p className={styles.kicker}>National Savings Certificate · VIII issue</p>
          <h1>NSC calculator</h1>
          <p>A 5-year post office certificate. Interest compounds every year and is paid with your money at the end. See what it grows to, and what it&apos;s worth after tax in each regime.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="nsc-amt">Amount invested</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="nsc-amt" type="number" inputMode="numeric" min={0} step={100} value={s.amount}
                onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {PRESETS.map((v) => (
                <button key={v} type="button" aria-pressed={s.amount === v} onClick={() => set({ amount: v })}>{short(v)}</button>
              ))}
            </div>
            {s.amount > 0 && s.amount < NSC_MIN && <p className={styles.warn}>The minimum is {inr(NSC_MIN)}, in multiples of ₹100.</p>}
          </div>

          <div className={styles.two}>
            <div>
              <label className={styles.lab} htmlFor="nsc-date">Bought on</label>
              <input id="nsc-date" className={styles.plain} type="date" value={s.purchase || (loaded ? iso(today) : "")}
                onChange={(e) => set({ purchase: e.target.value })} />
            </div>
            <div>
              <label className={styles.lab} htmlFor="nsc-rate">Interest</label>
              <div className={styles.unit}>
                <input id="nsc-rate" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rate}
                  onChange={(e) => set({ rate: Math.max(0, Math.min(15, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
          </div>
          {s.rate !== NSC_RATE && <button type="button" className={styles.reset} onClick={() => set({ rate: NSC_RATE })}>Use the current rate ({NSC_RATE}%)</button>}

          <fieldset className={styles.taxIn}>
            <legend>For the tax picture</legend>
            <div className={styles.two}>
              <div>
                <label className={styles.lab} htmlFor="nsc-slab">Your slab</label>
                <select id="nsc-slab" className={styles.plain} value={s.slab} onChange={(e) => set({ slab: +e.target.value })}>
                  {SLABS.map((x) => <option key={x} value={x}>{x === 0 ? "No tax" : `${x}%`}</option>)}
                </select>
              </div>
              <div>
                <label className={styles.lab} htmlFor="nsc-room">80C room left</label>
                <div className={styles.money}>
                  <span>₹</span>
                  <input id="nsc-room" type="number" inputMode="numeric" min={0} max={LIMIT_80C} step={1000} value={s.room80c}
                    onChange={(e) => set({ room80c: Math.max(0, Math.min(LIMIT_80C, +e.target.value || 0)) })} />
                </div>
              </div>
            </div>
            <p className={styles.hint}>₹1.5 lakh minus what you&apos;ve already put in PPF, ELSS, insurance and so on this year.</p>
          </fieldset>
        </form>

        <section className={styles.cert} aria-live="polite">
          <div className={styles.certIn}>
            <div className={styles.certTop}>
              <span>Savings certificate</span>
              <span className={styles.specimen}>Estimate</span>
            </div>
            <div className={styles.seal} aria-hidden>
              <svg viewBox="0 0 100 100">
                <path d="M50 2l6 9 10-4 3 10 11 0-1 11 10 5-5 10 7 8-9 6 3 11-11 2-2 11-10-4-7 8-7-8-10 4-2-11-11-2 3-11-9-6 7-8-5-10 10-5-1-11 11 0 3-10 10 4z" />
                <circle cx="50" cy="50" r="30" />
              </svg>
              <span><b>{NSC_TERM}</b>YEARS</span>
            </div>
            <dl className={styles.fields}>
              <div><dt>Face value</dt><dd>{inr(s.amount)}</dd></div>
              <div><dt>Rate</dt><dd>{s.rate}% a year, compounded yearly</dd></div>
              <div><dt>Bought</dt><dd>{loaded ? fmtDate(bought) : "—"}</dd></div>
              <div><dt>Matures</dt><dd>{loaded ? fmtDate(matures) : "—"}</dd></div>
            </dl>
            <p className={styles.k}>Maturity value</p>
            <div className={styles.big}>{inr(res.maturity)}</div>
            <p className={styles.sub}>
              Interest {inr(res.interest)} · your money grows {res.multiple ? res.multiple.toFixed(3) : 0}×
            </p>
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.steps}`}>
        <h2>Five steps up</h2>
        <p className={styles.hint}>Each year&apos;s interest is added to the certificate, so the next year earns on a bigger amount.</p>
        <div className={styles.ladder}>
          {res.rows.map((r) => (
            <div key={r.year} className={styles.rung}>
              <b className={styles.rungVal}>{short(r.closing)}</b>
              <div className={styles.col}>
                <i className={styles.gain} style={{ height: (r.interest / top) * 100 + "%" }} title={`Interest ${inr(r.interest)}`} />
                <i className={styles.base} style={{ height: (r.opening / top) * 100 + "%" }} />
              </div>
              <span>Year {r.year}</span>
              <small>+{inr(r.interest)}</small>
            </div>
          ))}
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.tax}`}>
        <h2>After tax</h2>
        <div className={styles.regimes}>
          <div className={better === "new" ? styles.best : ""}>
            <h3>New regime</h3>
            <dl>
              <div><dt>Tax on interest, all 5 years</dt><dd className={styles.neg}>−{inr(res.newRegime.tax)}</dd></div>
              <div><dt>80C saving</dt><dd>None</dd></div>
              <div className={styles.net}><dt>What you keep</dt><dd>{inr(res.newRegime.net)}</dd></div>
            </dl>
            <p>Works out to <b>{res.newRegime.yieldPct.toFixed(2)}%</b> a year after tax.</p>
          </div>
          <div className={better === "old" ? styles.best : ""}>
            <h3>Old regime <small>with 80C room each year</small></h3>
            <dl>
              <div><dt>Tax saved on the deposit</dt><dd className={styles.pos}>+{inr(res.oldRegime.saving)}</dd></div>
              <div><dt>Tax on year 5 interest</dt><dd className={styles.neg}>−{inr(res.oldRegime.tax)}</dd></div>
              <div className={styles.net}><dt>What you keep</dt><dd>{inr(res.oldRegime.net)}</dd></div>
            </dl>
            <p>Works out to <b>{res.oldRegime.yieldPct.toFixed(2)}%</b> a year, counting the tax saved.</p>
          </div>
        </div>
        <p className={styles.hint}>
          {s.slab === 0
            ? "With no tax to pay, both regimes give you the full maturity value."
            : `In the old regime, interest for years 1 to 4 is taxable but can be claimed under 80C as reinvested, so it cancels out if you have 80C room in those years. The deposit counts for ${inr(res.depositDeduction)} of 80C this year.`}
        </p>

        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Opening</th><th>Interest</th><th>Closing</th><th>Interest under 80C?</th></tr></thead>
            <tbody>
              {res.rows.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td><td>{inr(r.opening)}</td><td>{inr(r.interest)}</td><td>{inr(r.closing)}</td>
                  <td>{r.claim80c ? "Yes, as reinvested" : "No, paid out"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Interest is 7.7%</b> for October–December 2026, unchanged since April 2023. The rate when you buy stays fixed for all 5 years.</li>
          <li><b>Buying:</b> at any post office, or online through India Post&apos;s internet banking. ₹1,000 minimum in multiples of ₹100, with no upper limit. Certificates are now issued electronically.</li>
          <li><b>Locked for 5 years.</b> You can only cash it early if the holder dies, or on a court order or if a pledge is enforced.</li>
          <li><b>Use as security:</b> you can pledge an NSC to a bank for a loan.</li>
          <li><b>Tax:</b> there&apos;s no TDS, but the interest is taxable. Declare it every year as accrued, or all at maturity. In the old regime, years 1–4 interest qualifies for 80C again.</li>
        </ul>
        <small>This is an estimate, not tax advice. Check the current rate with your post office.</small>
      </section>
    </div>
  );
}
