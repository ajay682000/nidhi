"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./mis.module.css";
import { inr, short } from "@/lib/ppf";
import { fmtMonth, monthIso, parseMonth } from "@/lib/emi";
import {
  MIS_DEFAULTS, MIS_LIMIT, MIS_MIN, MIS_MONTHS, MIS_RATE, SLABS, calcMis,
  type MisHolder, type MisInputs,
} from "@/lib/mis";

const KEY = "mis-calc-v1";
const FALLBACK_MONTH = new Date(2026, 0, 1); // replaced by the real month after hydration
const PRESETS = [100000, 300000, 500000, 900000, 1500000];
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

export default function MisCalculator() {
  const [s, setS] = useState<MisInputs>(MIS_DEFAULTS);
  const [thisMonth, setThisMonth] = useState<Date>(FALLBACK_MONTH);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = new Date();
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...MIS_DEFAULTS, ...v });
    } catch {}
    setThisMonth(new Date(t.getFullYear(), t.getMonth(), 1));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<MisInputs>) => setS((p) => ({ ...p, ...patch }));
  const res = useMemo(() => calcMis(s), [s]);
  const start = parseMonth(s.start) || thisMonth;
  const first = addMonths(start, 1);
  const maturity = addMonths(start, MIS_MONTHS);

  const years = useMemo(() => {
    const out: { label: string; months: Date[] }[] = [];
    for (let y = 0; y < 5; y++) {
      const months: Date[] = [];
      for (let m = 0; m < 12; m++) months.push(addMonths(start, 1 + y * 12 + m));
      out.push({ label: `Year ${y + 1}`, months });
    }
    return out;
  }, [start]);

  const e = res.early;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Post Office <span>MIS</span> calculator</h1>
          <p>Put in a lump sum once and get interest in your savings account every month for 5 years, then your money back. See the monthly income, the tax on it, and what happens if you close early.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(ev) => ev.preventDefault()} noValidate>
          <div>
            <span className={styles.lab}>Account</span>
            <div className={styles.seg} role="group" aria-label="Account type">
              {(["single", "joint"] as MisHolder[]).map((h) => (
                <button key={h} type="button" aria-pressed={s.holder === h} onClick={() => set({ holder: h })}>
                  {h === "single" ? "Single" : "Joint (up to 3)"} <small>up to {short(MIS_LIMIT[h])}</small>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="mis-amt">Deposit</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="mis-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amount}
                onChange={(ev) => set({ amount: Math.max(0, +ev.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {PRESETS.filter((v) => v <= res.limit).map((v) => (
                <button key={v} type="button" aria-pressed={s.amount === v} onClick={() => set({ amount: v })}>{short(v)}</button>
              ))}
            </div>
            {res.capped && <p className={styles.warn}>A {s.holder} account takes up to {inr(res.limit)}, so that&apos;s what&apos;s counted.</p>}
            {res.belowMin && <p className={styles.warn}>The minimum deposit is {inr(MIS_MIN)}.</p>}
          </div>

          <div className={styles.two}>
            <div>
              <label className={styles.lab} htmlFor="mis-rate">Interest</label>
              <div className={styles.unit}>
                <input id="mis-rate" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rate}
                  onChange={(ev) => set({ rate: Math.max(0, Math.min(15, +ev.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
            <div>
              <label className={styles.lab} htmlFor="mis-start">Opening month</label>
              <input id="mis-start" className={styles.plain} type="month" value={s.start || (loaded ? monthIso(thisMonth) : "")}
                onChange={(ev) => set({ start: ev.target.value })} />
            </div>
          </div>
          {s.rate !== MIS_RATE && <button type="button" className={styles.reset} onClick={() => set({ rate: MIS_RATE })}>Use the current rate ({MIS_RATE}%)</button>}

          <div>
            <label className={styles.lab} htmlFor="mis-slab">Your income tax slab</label>
            <select id="mis-slab" className={styles.plain} value={s.slab} onChange={(ev) => set({ slab: +ev.target.value })}>
              {SLABS.map((x) => <option key={x} value={x}>{x === 0 ? "No tax" : `${x}%`}</option>)}
            </select>
          </div>

          <label className={styles.check}>
            <input type="checkbox" checked={s.reinvest} onChange={(ev) => set({ reinvest: ev.target.checked })} />
            <span>Put each payout into a Post Office RD <small>a popular way to grow the income</small></span>
          </label>
          {s.reinvest && (
            <div>
              <label className={styles.lab} htmlFor="mis-rd">RD interest</label>
              <div className={styles.unit}>
                <input id="mis-rd" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rdRate}
                  onChange={(ev) => set({ rdRate: Math.max(0, Math.min(15, +ev.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
          )}
        </form>

        <section className={styles.envelope} aria-live="polite">
          <div className={styles.stamp} aria-hidden><span>₹</span><small>MONTHLY</small></div>
          <p className={styles.k}>Every month you get</p>
          <div className={styles.big}>{inr(res.monthly)}</div>
          <p className={styles.sub}>
            {s.slab > 0 ? <>About <b>{inr(res.monthlyAfterTax)}</b> after {s.slab}% tax · </> : null}
            {inr(res.yearly)} a year
          </p>

          <dl className={styles.facts}>
            <div><dt>Deposit</dt><dd>{inr(res.deposit)}</dd></div>
            <div><dt>Interest over 5 years</dt><dd>{inr(res.total)}</dd></div>
            {s.slab > 0 && <div><dt>Tax on it, at {s.slab}% + cess</dt><dd className={styles.neg}>−{inr(res.taxTotal)}</dd></div>}
            <div><dt>First payout</dt><dd>{loaded ? fmtMonth(first) : "—"}</dd></div>
            <div><dt>Deposit back on</dt><dd>{loaded ? fmtMonth(maturity) : "—"}</dd></div>
          </dl>

          {s.reinvest && (
            <div className={styles.rd}>
              <span>RD at maturity</span>
              <b>{inr(res.rdMaturity)}</b>
              <small>{inr(res.monthly)} a month for 60 months at {s.rdRate}% earns {inr(res.rdInterest)} more than taking the payouts.</small>
            </div>
          )}

          <div className={styles.total}>
            <span>After 5 years you&apos;ll have received</span>
            <b>{inr(res.endWealth)}</b>
            <small>{inr(res.deposit)} back + {s.reinvest ? `${inr(res.rdMaturity)} from the RD` : `${inr(res.total)} in payouts`}, before tax</small>
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.cal}`}>
        <h2>60 payouts</h2>
        <p className={styles.hint}>{inr(res.monthly)} lands in your post office savings account each month. You can set it to move to an RD automatically.</p>
        <div className={styles.years}>
          {years.map((y, yi) => (
            <div key={y.label} className={styles.year}>
              <b>{y.label}</b>
              <div className={styles.tiles}>
                {y.months.map((m, mi) => (
                  <span key={mi} title={loaded ? fmtMonth(m) : undefined}
                    className={yi * 12 + mi + 1 <= e.months ? styles.tileOn : ""}>
                    {loaded ? m.toLocaleDateString("en-IN", { month: "short" }) : "·"}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className={styles.hint}>Running total after 5 years: {inr(res.total)}. Highlighted tiles are the payouts you&apos;d get if you closed after {e.months} months (below).</p>
      </section>

      <section className={`${styles.wrap} ${styles.early}`}>
        <h2>Closing early?</h2>
        <div className={styles.earlyBox}>
          <div>
            <label className={styles.lab} htmlFor="mis-close">Close after <b>{e.months} months</b> <span className={styles.hint}>({(e.months / 12).toFixed(1)} years)</span></label>
            <input id="mis-close" className={styles.range} type="range" min={12} max={59} step={1} value={e.months}
              style={{ ["--p" as string]: ((e.months - 12) / 47) * 100 + "%" }}
              onChange={(ev) => set({ closeAfter: +ev.target.value })} />
            <div className={styles.ticks}><span>1 year</span><span>3 years</span><span>5 years</span></div>
          </div>
          <dl className={styles.facts}>
            <div><dt>Payouts received</dt><dd>{inr(e.interest)}</dd></div>
            <div><dt>Penalty, {e.penaltyPct}% of deposit</dt><dd className={styles.neg}>−{inr(e.penalty)}</dd></div>
            <div><dt>Deposit returned</dt><dd>{inr(e.back)}</dd></div>
            <div className={styles.strong}><dt>Net earned</dt><dd>{inr(e.net)}</dd></div>
          </dl>
        </div>
        <p className={styles.hint}>No closing in the first year. 2% is deducted before 3 years and 1% after that.</p>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Interest is 7.4%</b> a year for October–December 2026, fixed for the whole 5 years once you open the account.</li>
          <li><b>Limits:</b> ₹1,000 minimum, then multiples of ₹1,000. Up to ₹9 lakh in a single account and ₹15 lakh in a joint account of up to 3 adults, with each holder owning an equal share.</li>
          <li><b>Payouts don&apos;t compound.</b> If you don&apos;t need the income, a Post Office time deposit or an RD will grow your money faster.</li>
          <li><b>Tax:</b> interest is taxed at your slab, with no 80C benefit. The post office doesn&apos;t deduct TDS, so declare it in your return.</li>
          <li><b>After 5 years</b> the deposit comes back. If the holder dies earlier, the account closes and the money goes to the nominee or legal heirs.</li>
        </ul>
        <small>This is an estimate. Check the current rate and rules at your post office before you invest.</small>
      </section>
    </div>
  );
}
