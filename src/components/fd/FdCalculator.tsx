"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./fd.module.css";
import { fmtDate, inr, iso, parseDate, short } from "@/lib/ppf";
import {
  FD_DEFAULTS, SENIOR_EXTRA, TDS_LIMIT, calcFd, daysBetween, fdEnd,
  type Comp, type FdInputs, type Payout,
} from "@/lib/fd";

const KEY = "fd-calc-v1";
const FALLBACK_TODAY = new Date(2026, 0, 1); // replaced by the real date after hydration
const AMOUNTS = [50000, 100000, 500000, 1000000];
const TENURES: { label: string; y: number; m: number; d: number }[] = [
  { label: "6 months", y: 0, m: 6, d: 0 },
  { label: "1 year", y: 1, m: 0, d: 0 },
  { label: "3 years", y: 3, m: 0, d: 0 },
  { label: "5 years", y: 5, m: 0, d: 0 },
  { label: "10 years", y: 10, m: 0, d: 0 },
];
const PAYOUTS: { v: Payout; label: string }[] = [
  { v: "cum", label: "At maturity" },
  { v: "m", label: "Monthly" },
  { v: "q", label: "Quarterly" },
  { v: "h", label: "Half-yearly" },
  { v: "y", label: "Yearly" },
];
const COMPS: { v: Comp; label: string }[] = [
  { v: 4, label: "Quarterly" },
  { v: 12, label: "Monthly" },
  { v: 2, label: "Half-yearly" },
  { v: 1, label: "Yearly" },
];
const SLABS = [0, 5, 10, 15, 20, 30];
const PAY_WORD: Record<Exclude<Payout, "cum">, string> = { m: "month", q: "quarter", h: "half-year", y: "year" };

export default function FdCalculator() {
  const [s, setS] = useState<FdInputs>(FD_DEFAULTS);
  const [today, setToday] = useState<Date>(FALLBACK_TODAY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = new Date();
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...FD_DEFAULTS, ...v });
    } catch {}
    setToday(new Date(t.getFullYear(), t.getMonth(), t.getDate()));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<FdInputs>) => setS((p) => ({ ...p, ...patch }));
  const start = parseDate(s.start) || today;

  const view = useMemo(() => {
    const days = daysBetween(start, fdEnd(start, s));
    let err = "";
    if (s.amt <= 0) err = "Enter the amount you want to deposit.";
    else if (days < 7) err = "An FD has to run for at least 7 days.";
    else if (days > 3653) err = "Most banks cap FDs at 10 years. The figures below go past that.";
    const res = calcFd(s, start);
    const limit = s.senior ? TDS_LIMIT.senior : TDS_LIMIT.normal;
    const tdsRows = res.rows.filter((o) => o.interest > limit).map((o) => o.label);
    const afterTax = res.interest * (1 - s.tax / 100);
    return { res, err, tdsRows, limit, afterTax };
  }, [s, start]);

  const { res } = view;
  const cum = s.payout === "cum";
  const pPct = s.amt + res.interest > 0 ? (s.amt / (s.amt + res.interest)) * 100 : 100;
  const tenureMatch = (t: (typeof TENURES)[number]) => +s.y === t.y && +s.m === t.m && +s.d === t.d;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <p className={styles.eyebrow}>Fixed deposit</p>
          <h1>FD calculator</h1>
          <p>Lock in a sum, pick a tenure and see what comes back. Works the way Indian banks do: quarterly compounding, simple interest for short deposits, and payout options.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset>
            <label className={styles.lab} htmlFor="fd-amt">Deposit amount</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="fd-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amt}
                onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {AMOUNTS.map((v) => (
                <button key={v} type="button" aria-pressed={s.amt === v} onClick={() => set({ amt: v })}>{short(v)}</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <label className={styles.lab} htmlFor="fd-rate">Interest rate <span className={styles.hint}>% a year, from your bank</span></label>
            <div className={styles.inrow}>
              <input type="range" min={3} max={10} step={0.05} aria-label="Interest rate slider" value={s.rate}
                onChange={(e) => set({ rate: +e.target.value })} />
              <input id="fd-rate" className={styles.narrow} type="number" inputMode="decimal" min={0.1} max={15} step={0.05} value={s.rate}
                onChange={(e) => { const v = +e.target.value; if (v > 0 && v <= 15) set({ rate: v }); }} />
            </div>
            <label className={styles.chk}>
              <input type="checkbox" checked={s.senior} onChange={(e) => set({ senior: e.target.checked })} />
              Senior citizen <span className={styles.hint}>adds {SENIOR_EXTRA}% at most banks</span>
            </label>
          </fieldset>

          <fieldset>
            <span className={styles.lab}>Tenure</span>
            <div className={styles.tenure}>
              <label><input type="number" inputMode="numeric" min={0} max={10} value={s.y}
                onChange={(e) => set({ y: Math.max(0, Math.min(20, +e.target.value || 0)) })} /><span>years</span></label>
              <label><input type="number" inputMode="numeric" min={0} max={11} value={s.m}
                onChange={(e) => set({ m: Math.max(0, Math.min(11, +e.target.value || 0)) })} /><span>months</span></label>
              <label><input type="number" inputMode="numeric" min={0} max={365} value={s.d}
                onChange={(e) => set({ d: Math.max(0, Math.min(365, +e.target.value || 0)) })} /><span>days</span></label>
            </div>
            <div className={styles.chips}>
              {TENURES.map((t) => (
                <button key={t.label} type="button" aria-pressed={tenureMatch(t)} onClick={() => set({ y: t.y, m: t.m, d: t.d })}>{t.label}</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <label className={styles.lab} htmlFor="fd-start">Start date <span className={styles.hint}>defaults to today</span></label>
            <div className={styles.inrow}>
              <input id="fd-start" type="date" value={s.start || (loaded ? iso(today) : "")} onChange={(e) => set({ start: e.target.value })} />
              <button type="button" className={styles.ghost} onClick={() => set({ start: "" })}>Today</button>
            </div>
          </fieldset>

          <fieldset>
            <label className={styles.lab} htmlFor="fd-payout">Interest paid</label>
            <select id="fd-payout" value={s.payout} onChange={(e) => set({ payout: e.target.value as Payout })}>
              {PAYOUTS.map((p) => <option key={p.v} value={p.v}>{p.label}{p.v === "cum" ? " (cumulative)" : " payout"}</option>)}
            </select>
            {cum && (
              <>
                <label className={styles.lab} htmlFor="fd-comp" style={{ marginTop: 14 }}>Compounding <span className={styles.hint}>banks use quarterly</span></label>
                <select id="fd-comp" value={s.comp} onChange={(e) => set({ comp: +e.target.value as Comp })}>
                  {COMPS.map((c) => <option key={c.v} value={c.v}>{c.label}</option>)}
                </select>
              </>
            )}
          </fieldset>

          <fieldset>
            <label className={styles.lab} htmlFor="fd-tax">Your income tax slab <span className={styles.hint}>FD interest is taxed as income</span></label>
            <select id="fd-tax" value={s.tax} onChange={(e) => set({ tax: +e.target.value })}>
              {SLABS.map((t) => <option key={t} value={t}>{t === 0 ? "Don't count tax" : t + "%"}</option>)}
            </select>
          </fieldset>
        </form>

        <section className={styles.cert} aria-live="polite">
          <div className={styles.certIn}>
            <p className={styles.k}>{cum ? "Maturity value" : "Total interest paid out"}</p>
            <div className={styles.big}>{inr(cum ? res.mat : res.interest)}</div>
            {view.err ? <p className={styles.err}>{view.err}</p> : (
              <p className={styles.dates}>
                {loaded ? <>{fmtDate(res.start)} → <b>{fmtDate(res.end)}</b> · {res.days.toLocaleString("en-IN")} days</> : " "}
              </p>
            )}

            <dl className={styles.facts}>
              <div><dt>Principal</dt><dd>{inr(s.amt)}</dd></div>
              <div><dt>Interest earned</dt><dd>{inr(res.interest)}</dd></div>
              {!cum && <div><dt>Each {PAY_WORD[s.payout as Exclude<Payout, "cum">]}</dt><dd>{inr(res.perPayout)}</dd></div>}
              <div><dt>Rate applied</dt><dd>{res.rate.toFixed(2)}%</dd></div>
              {cum && <div><dt>Effective yield</dt><dd>{(res.yieldPa * 100).toFixed(2)}% a year</dd></div>}
              {s.tax > 0 && <div><dt>Interest after tax</dt><dd>{inr(view.afterTax)}</dd></div>}
            </dl>

            <div className={styles.donutRow}>
              <div className={styles.donut} style={{ ["--p" as string]: pPct + "%" }} role="img"
                aria-label={`Principal ${pPct.toFixed(0)}%, interest ${(100 - pPct).toFixed(0)}%`}>
                <span>{s.amt ? "+" + ((res.interest / s.amt) * 100).toFixed(1) + "%" : "–"}</span>
              </div>
              <ul className={styles.key}>
                <li style={{ ["--c" as string]: "var(--wine)" }}>Principal <b>{short(s.amt)}</b></li>
                <li style={{ ["--c" as string]: "var(--gold)" }}>Interest <b>{short(res.interest)}</b></li>
              </ul>
            </div>
            {res.simple && !view.err && <p className={styles.small}>Under 6 months, so this is simple interest with no compounding.</p>}
          </div>
        </section>
      </div>

      {view.tdsRows.length > 0 && (
        <div className={styles.wrap}>
          <p className={styles.notice}>
            Interest in {view.tdsRows.length > 3 ? view.tdsRows.slice(0, 3).join(", ") + " and more" : view.tdsRows.join(", ")} is over {inr(view.limit)}, so the bank will
            likely deduct 10% TDS. You can claim it back when you file your return, or submit Form {s.senior ? "15H" : "15G"} if your total income is under the taxable limit.
          </p>
        </div>
      )}

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Year by year</h2>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Until</th><th>Opening</th><th>{cum ? "Interest added" : "Interest paid"}</th><th>Closing</th></tr></thead>
            <tbody>
              {res.rows.map((o) => (
                <tr key={o.label}>
                  <td>{o.label}</td><td>{loaded ? fmtDate(o.to) : ""}</td><td>{inr(o.open)}</td><td>{inr(o.interest)}</td><td>{inr(o.close)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Rates differ by bank and tenure.</b> Use the rate your bank quotes for the exact tenure you pick. Small finance banks usually pay more than large banks.</li>
          <li><b>Compounding:</b> most banks compound quarterly. Deposits under 6 months get simple interest.</li>
          <li><b>Monthly payout</b> is a little less than a quarter of the quarterly payout, because the bank discounts it for paying you earlier.</li>
          <li><b>Tax:</b> interest is added to your income and taxed at your slab. Banks deduct 10% TDS when a year&apos;s interest passes ₹50,000 (₹1,00,000 for senior citizens).</li>
          <li><b>Tax-saver FD:</b> a 5-year lock-in FD qualifies for Section 80C deductions under the old regime. It can&apos;t be broken early.</li>
          <li><b>Safety:</b> DICGC insures up to ₹5 lakh per depositor per bank, interest included.</li>
          <li><b>Breaking an FD early</b> usually costs 0.5–1% off the rate for the period it actually ran.</li>
        </ul>
        <small>This is an estimate. Banks differ in how they count days, round interest and handle the final broken period, so your bank&apos;s figure can be a few rupees off.</small>
      </section>
    </div>
  );
}
