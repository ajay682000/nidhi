"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./tax.module.css";
import { inr, short } from "@/lib/ppf";
import {
  LIMITS, STD_DED, TAX_DEFAULTS, breakEvenDeductions, calcTax,
  type Age, type RegimeResult, type TaxInputs,
} from "@/lib/tax";

const KEY = "tax-calc-v1";
const AGES: { v: Age; label: string }[] = [
  { v: "lt60", label: "Under 60" },
  { v: "60to80", label: "60 to 79" },
  { v: "80plus", label: "80+" },
];

type NumKey = Exclude<keyof TaxInputs, "age">;

function Money({ id, label, hint, value, onChange }: { id: string; label: string; hint?: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className={styles.lab} htmlFor={id}>{label} {hint && <span className={styles.hint}>{hint}</span>}</label>
      <div className={styles.money}>
        <span>₹</span>
        <input id={id} type="number" inputMode="numeric" min={0} step={1000} value={value}
          onChange={(e) => onChange(Math.max(0, +e.target.value || 0))} />
      </div>
    </div>
  );
}

const slabLabel = (from: number, to: number | null) =>
  to == null ? `Above ${short(from)}` : from === 0 ? `Up to ${short(to)}` : `${short(from)} – ${short(to)}`;

function Breakdown({ r, title }: { r: RegimeResult; title: string }) {
  return (
    <div className={styles.bd}>
      <h3>{title}</h3>
      <table>
        <tbody>
          <tr><td>Gross income</td><td>{inr(r.gross)}</td></tr>
          {r.deductions.map((d) => <tr key={d.label} className={styles.minus}><td>− {d.label}</td><td>{inr(d.amount)}</td></tr>)}
          <tr className={styles.sum}><td>Taxable income</td><td>{inr(r.taxable)}</td></tr>
        </tbody>
      </table>
      <table className={styles.slabT}>
        <thead><tr><th>Slab</th><th>Rate</th><th>Tax</th></tr></thead>
        <tbody>
          {r.slabs.map((l) => (
            <tr key={l.from} className={l.amount > 0 ? "" : styles.idle}>
              <td>{slabLabel(l.from, l.to)}</td><td>{l.rate}%</td><td>{inr(l.tax)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table>
        <tbody>
          <tr><td>Tax on slabs</td><td>{inr(r.slabTax)}</td></tr>
          {r.rebate > 0 && <tr className={styles.minus}><td>− Rebate (sec 87A / 157)</td><td>{inr(r.rebate)}</td></tr>}
          {r.surcharge > 0 && <tr><td>+ Surcharge</td><td>{inr(r.surcharge)}</td></tr>}
          <tr><td>+ Health &amp; education cess 4%</td><td>{inr(r.cess)}</td></tr>
          <tr className={styles.sum}><td>Total tax</td><td>{inr(r.total)}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

export default function TaxCalculator() {
  const [s, setS] = useState<TaxInputs>(TAX_DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...TAX_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<TaxInputs>) => setS((p) => ({ ...p, ...patch }));
  const num = (k: NumKey) => ({ value: s[k], onChange: (v: number) => set({ [k]: v } as Partial<TaxInputs>) });

  const view = useMemo(() => {
    const nw = calcTax(s, "new"), old = calcTax(s, "old");
    return { nw, old, diff: Math.abs(nw.total - old.total), best: nw.total <= old.total ? "new" : "old", be: breakEvenDeductions(s) };
  }, [s]);
  const { nw, old } = view;
  const oldDedNow = s.hra + Math.min(s.c80, LIMITS.c80) + Math.min(s.d80, LIMITS.d80) + Math.min(s.nps1b, LIMITS.nps1b) + Math.min(s.homeInt, LIMITS.homeInt) + s.otherDed;

  const card = (r: RegimeResult, name: string) => {
    const win = view.diff >= 1 && view.best === r.regime;
    return (
      <div className={`${styles.card} ${win ? styles.win : ""}`}>
        <div className={styles.cardHead}>
          <h2>{name}</h2>
          {win && <span className={styles.badge}>Lower tax</span>}
        </div>
        <p className={styles.k}>Tax for the year</p>
        <div className={styles.big}><mark>{inr(r.total)}</mark></div>
        <dl>
          <div><dt>Each month</dt><dd>{inr(r.total / 12)}</dd></div>
          <div><dt>Taxable income</dt><dd>{inr(r.taxable)}</dd></div>
          <div><dt>Effective rate</dt><dd>{r.effRate.toFixed(2)}%</dd></div>
          <div><dt>Income after tax</dt><dd>{inr((r.gross - r.total) / 12)}/mo</dd></div>
        </dl>
      </div>
    );
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <p className={styles.tag}>FY 2026-27 · Tax year 2026-27</p>
          <h1>Income tax calculator</h1>
          <p>Work out your income tax under both the new and old regimes, side by side, and see which one leaves you with more.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset>
            <legend>Income</legend>
            <Money id="tx-sal" label="Salary or pension" hint="gross, for the year" {...num("salary")} />
            <p className={styles.under}>{s.salary > 0 ? `${short(s.salary)} a year · ${inr(s.salary / 12)} a month` : " "}</p>
            <Money id="tx-oth" label="Other income" hint="interest, rent after 30%, etc." {...num("other")} />
            <div>
              <span className={styles.lab}>Your age</span>
              <div className={styles.seg} role="group" aria-label="Age">
                {AGES.map((a) => (
                  <button key={a.v} type="button" aria-pressed={s.age === a.v} onClick={() => set({ age: a.v })}>{a.label}</button>
                ))}
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Deductions <span>old regime only</span></legend>
            <Money id="tx-hra" label="HRA exemption" hint="the exempt part" {...num("hra")} />
            <Money id="tx-80c" label="80C" hint={`PF, PPF, ELSS, insurance · max ${short(LIMITS.c80)}`} {...num("c80")} />
            <Money id="tx-80d" label="80D health insurance" hint="₹25K, ₹50K for parents 60+" {...num("d80")} />
            <Money id="tx-nps" label="NPS, 80CCD(1B)" hint={`max ${short(LIMITS.nps1b)}`} {...num("nps1b")} />
            <Money id="tx-home" label="Home loan interest" hint={`self-occupied · max ${short(LIMITS.homeInt)}`} {...num("homeInt")} />
            <Money id="tx-od" label="Other deductions" hint="80E, 80G, 80TTA, professional tax" {...num("otherDed")} />
          </fieldset>

          <fieldset>
            <legend>Both regimes</legend>
            <Money id="tx-enps" label="Employer's NPS contribution" hint="80CCD(2)" {...num("empNps")} />
            <p className={styles.under}>Standard deduction of {short(STD_DED.new)} (new) or {short(STD_DED.old)} (old) is applied to salary automatically.</p>
          </fieldset>
        </form>

        <section className={styles.results} aria-live="polite">
          <div className={styles.verdict}>
            {view.diff < 1 ? (
              <p><b>Both regimes cost the same</b> at this income.</p>
            ) : (
              <p>The <b>{view.best} regime</b> saves you <mark>{inr(view.diff)}</mark> a year ({inr(view.diff / 12)} a month).</p>
            )}
            {view.be != null && view.be > 0 && (
              <small>
                The old regime only wins if your deductions (beyond the standard deduction) reach about <b>{inr(view.be)}</b>.
                You&apos;ve entered {inr(oldDedNow)}.
              </small>
            )}
            {view.be === 0 && <small>The old regime is cheaper even without deductions at this income.</small>}
          </div>

          <div className={styles.cards}>
            {card(nw, "New regime")}
            {card(old, "Old regime")}
          </div>

          <div className={styles.bars} role="img" aria-label={`New regime ${inr(nw.total)}, old regime ${inr(old.total)}`}>
            {[nw, old].map((r) => {
              const top = Math.max(nw.total, old.total) || 1;
              return (
                <div key={r.regime}>
                  <span>{r.regime === "new" ? "New" : "Old"}</span>
                  <i style={{ width: (r.total / top) * 100 + "%" }} className={view.best === r.regime && view.diff >= 1 ? styles.hl : ""} />
                  <b>{short(r.total)}</b>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.detail}`}>
        <h2>How it&apos;s worked out</h2>
        <div className={styles.bdGrid}>
          <Breakdown r={nw} title="New regime" />
          <Breakdown r={old} title="Old regime" />
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>New regime is the default.</b> Salaried people can pick either regime every year when filing. People with business income can switch back to the new regime only once.</li>
          <li><b>No tax up to ₹12 lakh</b> of taxable income in the new regime, thanks to a rebate of up to ₹60,000. For salaried people that&apos;s ₹12.75 lakh of salary after the standard deduction. Just above ₹12 lakh, marginal relief caps your tax at the income over ₹12 lakh.</li>
          <li><b>Old regime slabs</b> start at ₹2.5 lakh (₹3 lakh for 60–79, ₹5 lakh for 80+), with a ₹12,500 rebate up to ₹5 lakh taxable.</li>
          <li><b>Surcharge</b> is 10% above ₹50 lakh, 15% above ₹1 crore and 25% above ₹2 crore (plus 37% above ₹5 crore in the old regime), with marginal relief at each step.</li>
          <li><b>New Income-tax Act:</b> from April 2026 the 1961 Act is replaced. &quot;Previous year&quot; and &quot;assessment year&quot; become &quot;tax year&quot;, and section numbers change (for example 87A is now 157), but the rates stay the same.</li>
          <li><b>Not covered:</b> capital gains, lottery and other special-rate income, which the rebate doesn&apos;t apply to. HRA exemption needs your rent and salary details, so enter the exempt amount from your payslip or Form 16.</li>
        </ul>
        <small>This is an estimate for resident individuals, not tax advice. Check incometax.gov.in or a tax professional before filing.</small>
      </section>
    </div>
  );
}
