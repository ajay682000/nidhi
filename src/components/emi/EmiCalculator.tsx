"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { Fragment, useEffect, useMemo, useState } from "react";
import styles from "./emi.module.css";
import NoCostEmi from "./NoCostEmi";
import { inr, short } from "@/lib/ppf";
import {
  EMI_DEFAULTS, LOAN_PRESETS, calcEmi, fmtMonth, monthIso, parseMonth,
  type EmiInputs, type TenureUnit,
} from "@/lib/emi";

const KEY = "emi-calc-v1";
const MODE_KEY = "emi-mode-v1";
type Mode = "loan" | "nocost";
const FALLBACK_START = new Date(2026, 0, 1); // replaced by this month after hydration

const plural = (n: number, w: string) => n + " " + w + (n === 1 ? "" : "s");
const monthsText = (n: number) => {
  const y = Math.floor(n / 12), m = n % 12;
  return [y ? plural(y, "year") : "", m ? plural(m, "month") : ""].filter(Boolean).join(" ") || "0 months";
};

export default function EmiCalculator() {
  const [s, setS] = useState<EmiInputs>(EMI_DEFAULTS);
  const [thisMonth, setThisMonth] = useState<Date>(FALLBACK_START);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [mode, setModeState] = useState<Mode>("loan");

  useEffect(() => {
    const t = new Date();
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...EMI_DEFAULTS, ...v });
      if (localStorage.getItem(MODE_KEY) === "nocost") setModeState("nocost");
    } catch {}
    setThisMonth(new Date(t.getFullYear(), t.getMonth(), 1));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const setMode = (m: Mode) => {
    setModeState(m);
    try { localStorage.setItem(MODE_KEY, m); } catch {}
  };
  const set = (patch: Partial<EmiInputs>) => { setS((p) => ({ ...p, ...patch })); setOpen(null); setPicked(null); };
  const start = parseMonth(s.start) || thisMonth;

  const view = useMemo(() => {
    const res = calcEmi(s, start);
    const base = s.extra > 0 ? calcEmi(s, start, 0) : res;
    return { res, base, saved: base.interest - res.interest, cut: base.months.length - res.months.length };
  }, [s, start]);
  const { res, base } = view;

  const maxTenure = s.unit === "y" ? 30 : 360;
  const setTenure = (v: number) => { const n = Math.round(v); if (n >= 1 && n <= maxTenure) set({ tenure: n }); };
  const switchUnit = (unit: TenureUnit) => {
    if (unit === s.unit) return;
    set({ unit, tenure: unit === "m" ? s.tenure * 12 : Math.max(1, Math.round(s.tenure / 12)) });
  };

  const pPct = res.total ? (s.amt / res.total) * 100 : 100;
  const topYear = Math.max(1, ...res.years.map((y) => y.paid));
  const pickedYear = picked != null ? res.years[picked] : null;
  const activePreset = LOAN_PRESETS.find((p) => p.amt === s.amt && p.rate === s.rate && p.tenure === s.tenure && s.unit === "y");

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>EMI calculator</h1>
          <p>
            {mode === "loan"
              ? <>Your monthly loan payment, the total interest you&apos;ll pay, and how much a little extra each month saves you.</>
              : <>&quot;No Cost EMI&quot; on a card purchase: the monthly amount, and the GST and fees it really costs you.</>}
          </p>
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.modes} role="tablist" aria-label="Calculator type">
          <button type="button" role="tab" aria-selected={mode === "loan"} onClick={() => setMode("loan")}>Loan EMI</button>
          <button type="button" role="tab" aria-selected={mode === "nocost"} onClick={() => setMode("nocost")}>No Cost EMI<small>0%</small></button>
        </div>
      </div>

      {mode === "nocost" ? <NoCostEmi /> : (<>
      <div className={styles.wrap}>
        <form className={styles.panel} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.presets} role="group" aria-label="Loan type examples">
            <span className={styles.hint}>Start from:</span>
            {LOAN_PRESETS.map((p) => (
              <button key={p.label} type="button" aria-pressed={activePreset?.label === p.label}
                onClick={() => set({ amt: p.amt, rate: p.rate, tenure: p.tenure, unit: "y" })}>{p.label} loan</button>
            ))}
          </div>

          <div className={styles.cols}>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="emi-amt">Loan amount <b>{short(s.amt)}</b></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="emi-amt" type="number" inputMode="numeric" min={0} step={10000} value={s.amt}
                  onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
              </div>
              <input type="range" min={50000} max={20000000} step={50000} aria-label="Loan amount slider"
                value={Math.min(20000000, Math.max(50000, s.amt))} onChange={(e) => set({ amt: +e.target.value })} />
              <div className={styles.scale}><span>₹50K</span><span>₹2 Cr</span></div>
            </div>

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="emi-rate">Interest rate <b>{s.rate}% a year</b></label>
              <div className={styles.unit}>
                <input id="emi-rate" type="number" inputMode="decimal" min={0} max={36} step={0.05} value={s.rate}
                  onChange={(e) => { const v = +e.target.value; if (v >= 0 && v <= 36) set({ rate: v }); }} />
                <span>%</span>
              </div>
              <input type="range" min={5} max={24} step={0.05} aria-label="Interest rate slider"
                value={Math.min(24, Math.max(5, s.rate))} onChange={(e) => set({ rate: +e.target.value })} />
              <div className={styles.scale}><span>5%</span><span>24%</span></div>
            </div>

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="emi-ten">Tenure <b>{monthsText(res.n)}</b></label>
              <div className={styles.inrow}>
                <input id="emi-ten" type="number" inputMode="numeric" min={1} max={maxTenure} value={s.tenure}
                  onChange={(e) => setTenure(+e.target.value)} />
                <div className={styles.seg} role="group" aria-label="Tenure unit">
                  <button type="button" aria-pressed={s.unit === "y"} onClick={() => switchUnit("y")}>Years</button>
                  <button type="button" aria-pressed={s.unit === "m"} onClick={() => switchUnit("m")}>Months</button>
                </div>
              </div>
              <input type="range" min={1} max={maxTenure} step={1} aria-label="Tenure slider"
                value={Math.min(maxTenure, s.tenure)} onChange={(e) => setTenure(+e.target.value)} />
              <div className={styles.scale}><span>1</span><span>{maxTenure} {s.unit === "y" ? "yrs" : "mo"}</span></div>
            </div>
          </div>

          <div className={styles.more}>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="emi-start">First EMI</label>
              <input id="emi-start" type="month" value={s.start || (loaded ? monthIso(thisMonth) : "")}
                onChange={(e) => set({ start: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="emi-extra">Extra each month <span className={styles.hint}>optional prepayment</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="emi-extra" type="number" inputMode="numeric" min={0} step={1000} value={s.extra}
                  onChange={(e) => set({ extra: Math.max(0, +e.target.value || 0) })} />
              </div>
            </div>
          </div>
        </form>
      </div>

      <section className={styles.band} aria-live="polite">
        <div className={`${styles.wrap} ${styles.bandIn}`}>
          <div className={styles.emiBox}>
            <p className={styles.k}>Monthly EMI</p>
            <div className={styles.big}>{inr(res.emi)}</div>
            <p className={styles.sub}>
              {s.extra > 0 ? <>+ {inr(s.extra)} extra = <b>{inr(res.emi + s.extra)}</b> a month</> : <>for {plural(res.n, "month")}</>}
            </p>
          </div>
          <dl className={styles.stats}>
            <div><dt>Principal</dt><dd>{inr(s.amt)}</dd></div>
            <div><dt>Total interest</dt><dd className={styles.sand}>{inr(res.interest)}</dd></div>
            <div><dt>Total you pay</dt><dd>{inr(res.total)}</dd></div>
            <div><dt>Last EMI</dt><dd>{loaded ? fmtMonth(res.end) : "–"}</dd></div>
          </dl>
          <div className={styles.splitWrap}>
            <div className={styles.split}><i style={{ width: pPct + "%" }} /></div>
            <div className={styles.key}>
              <span style={{ ["--c" as string]: "var(--green-hi)" }}>Principal {pPct.toFixed(0)}%</span>
              <span style={{ ["--c" as string]: "var(--sand)" }}>Interest {(100 - pPct).toFixed(0)}%</span>
            </div>
          </div>
        </div>
      </section>

      {s.extra > 0 && res.emi > 0 && (
        <div className={styles.wrap}>
          <div className={styles.saving}>
            <b>Paying {inr(s.extra)} extra a month</b> saves {inr(view.saved)} in interest and finishes the loan {monthsText(view.cut)} early
            {loaded ? <> ({fmtMonth(res.end)} instead of {fmtMonth(base.end)})</> : null}.
          </div>
        </div>
      )}

      <section className={`${styles.wrap} ${styles.chartSec}`}>
        <div className={styles.chartHead}>
          <h2>What you pay each year</h2>
          <div className={styles.legend}>
            <span style={{ ["--c" as string]: "var(--green)" }}>Principal</span>
            <span style={{ ["--c" as string]: "var(--sand)" }}>Interest</span>
          </div>
        </div>
        <div className={styles.bars} role="img" aria-label="Principal and interest paid in each calendar year">
          {res.years.map((y, i) => (
            <button key={y.year} type="button" aria-label={String(y.year)} className={picked === i ? styles.on : ""} onClick={() => setPicked(i)}>
              <s style={{ height: (y.interest / topYear) * 100 + "%" }} />
              <u style={{ height: (y.principal / topYear) * 100 + "%" }} />
            </button>
          ))}
        </div>
        <div className={styles.axis}><span>{res.years[0]?.year}</span><span>{res.years[res.years.length - 1]?.year}</span></div>
        <p className={styles.tip}>
          {pickedYear
            ? `${pickedYear.year}: principal ${inr(pickedYear.principal)}, interest ${inr(pickedYear.interest)}, balance left ${inr(pickedYear.bal)}`
            : "Tap a bar to see that year. Early on most of each EMI goes to interest."}
        </p>
      </section>

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Repayment schedule</h2>
        <p className={styles.hint}>Tap a year to see its months.</p>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Principal</th><th>Interest</th><th>Total paid</th><th>Balance</th><th>Repaid</th></tr></thead>
            <tbody>
              {res.years.map((y, i) => (
                <Fragment key={y.year}>
                  <tr className={styles.yr} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                    <td><span className={styles.caret}>{open === i ? "▾" : "▸"}</span> {y.year}</td>
                    <td>{inr(y.principal)}</td><td>{inr(y.interest)}</td><td>{inr(y.paid)}</td><td>{inr(y.bal)}</td>
                    <td><span className={styles.meter}><i style={{ width: y.paidPct + "%" }} /></span>{y.paidPct.toFixed(0)}%</td>
                  </tr>
                  {open === i && res.months.filter((m) => m.date.getFullYear() === y.year).map((m) => (
                    <tr key={+m.date} className={styles.mo}>
                      <td>{m.date.toLocaleDateString("en-IN", { month: "short" })}</td>
                      <td>{inr(m.principal)}</td><td>{inr(m.interest)}</td><td>{inr(m.emi)}</td><td>{inr(m.bal)}</td><td />
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)</b>, where r is the yearly rate ÷ 12 and n is the number of months.</li>
          <li><b>Interest comes first.</b> Each EMI pays the month&apos;s interest on what you still owe, and the rest goes to the principal. That&apos;s why early EMIs are mostly interest.</li>
          <li><b>Prepay early.</b> Extra payments in the first few years save far more interest than the same amount near the end.</li>
          <li><b>Floating-rate loans:</b> there are no prepayment charges on floating-rate loans taken by individuals. When the rate changes, banks usually change the tenure, not the EMI.</li>
          <li><b>Tax (old regime):</b> home loan interest up to ₹2 lakh a year is deductible under Section 24(b), and principal under 80C. Education loan interest is deductible under 80E.</li>
          <li><b>Loan type buttons</b> fill in example figures only. Use the rate your lender actually offers you.</li>
        </ul>
        <small>This is an estimate. Lenders may charge broken-period interest before the first EMI, round the EMI, or add processing fees and insurance, so the actual figures can differ slightly.</small>
      </section>
      </>)}
    </div>
  );
}
