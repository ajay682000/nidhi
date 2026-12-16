"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./gratuity.module.css";
import { fmtDate, inr, iso, parseDate, short } from "@/lib/ppf";
import {
  GRATUITY_CAP, GRATUITY_DEFAULTS, calcGratuity,
  type EmpType, type GratuityInputs, type Reason,
} from "@/lib/gratuity";

const KEY = "gratuity-calc-v1";
const FALLBACK_TODAY = new Date(2026, 0, 1); // replaced by the real date after hydration
const MILESTONES = [5, 10, 15, 20, 25, 30];

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export default function GratuityCalculator() {
  const [s, setS] = useState<GratuityInputs>(GRATUITY_DEFAULTS);
  const [today, setToday] = useState<Date>(FALLBACK_TODAY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = new Date();
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...GRATUITY_DEFAULTS, ...v });
    } catch {}
    setToday(new Date(t.getFullYear(), t.getMonth(), t.getDate()));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<GratuityInputs>) => setS((p) => ({ ...p, ...patch }));
  const join = parseDate(s.join) || today;
  const leave = parseDate(s.leave) || today;

  const view = useMemo(() => {
    const bad = leave <= join;
    const res = calcGratuity(s, join, leave);
    // what it grows to at the same pay, for permanent staff leaving normally
    const perYear = (res.wages * (s.covered || s.type === "fixed" ? 15 / 26 : 15 / 30));
    const miles = MILESTONES.map((y) => ({ y, amt: Math.min(GRATUITY_CAP, perYear * y), capped: perYear * y > GRATUITY_CAP }));
    return { res, bad, perYear, miles };
  }, [s, join, leave]);
  const { res } = view;
  const svc = res.service;
  const topMile = Math.max(1, ...view.miles.map((m) => m.amt));

  const num = (v: string) => Math.max(0, +v || 0);

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Gratuity <em>calculator</em></h1>
          <p>The lump sum your employer owes you for long service. Updated for the new labour codes: the 50% wage rule, and gratuity after one year for fixed-term staff.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="gr-basic">Last monthly basic + DA</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="gr-basic" type="number" inputMode="numeric" min={0} step={1000} value={s.basic}
                onChange={(e) => set({ basic: num(e.target.value) })} />
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="gr-gross">Total monthly pay <span className={styles.hint}>optional, for the 50% rule</span></label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="gr-gross" type="number" inputMode="numeric" min={0} step={1000} value={s.gross}
                onChange={(e) => set({ gross: num(e.target.value) })} />
            </div>
            <p className={styles.under}>
              {res.wageBumped
                ? `Basic + DA is under half your pay, so ${inr(res.wages)} (50% of pay) is used as wages.`
                : "If basic + DA is less than half of your total pay, half your pay counts as wages."}
            </p>
          </div>

          <div className={styles.dates}>
            <div>
              <label className={styles.lab} htmlFor="gr-join">Joined on</label>
              <input id="gr-join" type="date" value={s.join} onChange={(e) => set({ join: e.target.value })} />
            </div>
            <div>
              <label className={styles.lab} htmlFor="gr-leave">Leaving on <span className={styles.hint}>or today</span></label>
              <input id="gr-leave" type="date" value={s.leave || (loaded ? iso(today) : "")} onChange={(e) => set({ leave: e.target.value })} />
            </div>
          </div>

          <div>
            <span className={styles.lab}>Type of job</span>
            <div className={styles.seg} role="group" aria-label="Type of job">
              {([["permanent", "Permanent"], ["fixed", "Fixed-term contract"]] as [EmpType, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={s.type === v} onClick={() => set({ type: v })}>{l}</button>
              ))}
            </div>
          </div>

          <div>
            <span className={styles.lab}>Reason for leaving</span>
            <div className={styles.seg} role="group" aria-label="Reason for leaving">
              {([["leave", "Resign or retire"], ["death", "Death or disablement"]] as [Reason, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={s.reason === v} onClick={() => set({ reason: v })}>{l}</button>
              ))}
            </div>
          </div>

          <div className={styles.checks}>
            <label><input type="checkbox" checked={s.covered} onChange={(e) => set({ covered: e.target.checked })} /> Employer has 10 or more employees <span className={styles.hint}>(covered by the law)</span></label>
            <label><input type="checkbox" checked={s.govt} onChange={(e) => set({ govt: e.target.checked })} /> Government employee <span className={styles.hint}>(fully tax-free)</span></label>
          </div>
        </form>

        <section className={styles.card} aria-live="polite">
          <div className={styles.cardIn}>
            <span className={`${styles.pill} ${res.eligible ? styles.yes : styles.no}`}>{res.eligible ? "Eligible" : "Not eligible yet"}</span>
            <p className={styles.k}>Your gratuity</p>
            <div className={styles.big}>{inr(res.amount)}</div>
            <p className={styles.why}>{view.bad ? "The leaving date must be after the joining date." : res.why}</p>

            <dl className={styles.facts}>
              <div><dt>Service</dt><dd>{plural(svc.y, "year")}, {plural(svc.m, "month")}, {plural(svc.d, "day")}</dd></div>
              <div><dt>Years counted</dt><dd>{s.type === "fixed" ? res.countedYears.toFixed(2) : res.countedYears}</dd></div>
              <div><dt>Wages used</dt><dd>{inr(res.wages)} a month</dd></div>
            </dl>

            <div className={styles.formula}>
              <span>{res.formula}</span>
              <b>
                {inr(res.wages)} × {s.covered || s.type === "fixed" ? "15 ÷ 26" : "15 ÷ 30"} × {s.type === "fixed" ? res.countedYears.toFixed(2) : res.countedYears}
                {" = "}{inr(res.uncapped)}
              </b>
              {res.capped && <small>Capped at the legal maximum of {short(GRATUITY_CAP)}. Employers may pay more.</small>}
            </div>

            <div className={styles.tax}>
              <label className={styles.lab} htmlFor="gr-recv">Amount you actually got <span className={styles.hint}>optional, if different</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="gr-recv" type="number" inputMode="numeric" min={0} step={1000} value={s.received}
                  onChange={(e) => set({ received: num(e.target.value) })} />
              </div>
              <div className={styles.taxRow}>
                <div><span>Tax-free</span><b>{inr(res.exempt)}</b></div>
                <div><span>Taxable</span><b className={res.taxable > 0 ? styles.warn : ""}>{inr(res.taxable)}</b></div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.miles}`}>
        <h2>If you stay longer</h2>
        <p className={styles.hint}>Gratuity at {inr(res.wages)} a month of wages{s.type === "fixed" ? "" : ", for whole years of service"}. A pay rise increases it for every past year too.</p>
        <div className={styles.mileList}>
          {view.miles.map((m) => (
            <div key={m.y} className={res.countedYears >= m.y && res.countedYears < m.y + 5 ? styles.here : ""}>
              <span>{m.y} years</span>
              <div className={styles.track}><i style={{ width: (m.amt / topMile) * 100 + "%" }} /></div>
              <b>{short(m.amt)}{m.capped ? " (cap)" : ""}</b>
            </div>
          ))}
        </div>
        {loaded && !view.bad && <p className={styles.hint}>Counting from {fmtDate(join)} to {fmtDate(leave)}.</p>}
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Formula:</b> last monthly basic + DA × 15 ÷ 26 × years of service. 15 days&apos; wages for each year, with a month counted as 26 working days.</li>
          <li><b>Rounding:</b> more than 6 months in your last year counts as a full year. 8 years 7 months is 9 years; 8 years 6 months is 8.</li>
          <li><b>Five years, mostly:</b> you need 5 years of continuous service. Courts have generally accepted 4 years and 240 days. There&apos;s no minimum on death or disablement.</li>
          <li><b>New labour codes (from 21 November 2025):</b> fixed-term employees get gratuity after 1 year, pro rata. And if allowances are more than half your pay, wages for gratuity are raised to 50% of pay.</li>
          <li><b>Tax:</b> fully tax-free for government employees. For others, up to ₹20 lakh in your lifetime is tax-free, and anything above is taxed as salary.</li>
          <li><b>Not covered by the law?</b> Employers with fewer than 10 employees don&apos;t have to pay. If they do, the tax-free part is worked out at 15 ÷ 30 of average salary for each completed year.</li>
        </ul>
        <small>This is an estimate, not legal or tax advice. Your employer&apos;s policy, state rules and the notified Social Security Rules decide the final amount.</small>
      </section>
    </div>
  );
}
