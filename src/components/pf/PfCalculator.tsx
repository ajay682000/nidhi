"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./pf.module.css";
import { inr, short } from "@/lib/ppf";
import { CEILINGS, PF_DEFAULTS, TAX_FREE_CONTRIB, calcPf, type PfBase, type PfInputs } from "@/lib/pf";

const KEY = "pf-calc-v1";

export default function PfCalculator() {
  const [s, setS] = useState<PfInputs>(PF_DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...PF_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<PfInputs>) => { setS((p) => ({ ...p, ...patch })); setPicked(null); };
  const res = useMemo(() => calcPf(s), [s]);
  const f = res.first;
  const monthlyIn = f.you + f.vpf + f.employer;
  const years = res.rows.length;

  // cumulative split for the chart
  const bars = useMemo(() => {
    const top = res.corpus || 1;
    const start = Math.max(0, s.balance);
    const out: { age: number; you: number; emp: number; other: number }[] = [];
    let you = 0, emp = 0;
    for (const r of res.rows) {
      you += r.you; emp += r.employer;
      const intr = Math.max(0, r.balance - you - emp - start);
      out.push({ age: r.age, you: (you / top) * 100, emp: (emp / top) * 100, other: ((start + intr) / top) * 100 });
    }
    return out;
  }, [res, s.balance]);
  const pickedRow = picked != null ? res.rows[picked] : null;
  const split = res.corpus ? [
    { k: "Your contributions", v: res.you, c: "var(--olive)" },
    { k: "Employer's EPF share", v: res.employer, c: "var(--mustard)" },
    { k: "Interest" + (s.balance > 0 ? " + current balance" : ""), v: res.corpus - res.you - res.employer, c: "var(--sage)" },
  ] : [];

  const int = (v: string, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(+v) || lo));

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>PF calculator</h1>
          <p>See what your Employees&apos; Provident Fund grows to by retirement, how each month&apos;s contribution is split, and the EPS pension you could get.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="pf-basic">Monthly basic + DA</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="pf-basic" type="number" inputMode="numeric" min={0} step={500} value={s.basic}
                onChange={(e) => set({ basic: Math.max(0, +e.target.value || 0) })} />
            </div>
          </div>

          <div className={styles.three}>
            <div>
              <label className={styles.lab} htmlFor="pf-age">Your age</label>
              <input id="pf-age" className={styles.plain} type="number" inputMode="numeric" min={15} max={60} value={s.age}
                onChange={(e) => set({ age: int(e.target.value, 15, 60) })} />
            </div>
            <div>
              <label className={styles.lab} htmlFor="pf-ret">Retire at</label>
              <input id="pf-ret" className={styles.plain} type="number" inputMode="numeric" min={s.age + 1} max={60} value={s.retire}
                onChange={(e) => set({ retire: Math.max(s.age + 1, int(e.target.value, 16, 60)) })} />
            </div>
            <div>
              <label className={styles.lab} htmlFor="pf-past">Years in EPF</label>
              <input id="pf-past" className={styles.plain} type="number" inputMode="numeric" min={0} max={40} value={s.pastService}
                onChange={(e) => set({ pastService: int(e.target.value, 0, 40) })} />
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="pf-bal">Current EPF balance</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="pf-bal" type="number" inputMode="numeric" min={0} step={1000} value={s.balance}
                onChange={(e) => set({ balance: Math.max(0, +e.target.value || 0) })} />
            </div>
          </div>

          <div className={styles.three}>
            <div>
              <label className={styles.lab} htmlFor="pf-rate">Interest</label>
              <div className={styles.unit}>
                <input id="pf-rate" type="number" inputMode="decimal" min={0} max={15} step={0.05} value={s.rate}
                  onChange={(e) => set({ rate: Math.max(0, Math.min(15, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
            <div>
              <label className={styles.lab} htmlFor="pf-hike">Pay rise</label>
              <div className={styles.unit}>
                <input id="pf-hike" type="number" inputMode="decimal" min={0} max={30} step={0.5} value={s.hike}
                  onChange={(e) => set({ hike: Math.max(0, Math.min(30, +e.target.value || 0)) })} />
                <span>%/yr</span>
              </div>
            </div>
            <div>
              <label className={styles.lab} htmlFor="pf-vpf">VPF</label>
              <div className={styles.unit}>
                <input id="pf-vpf" type="number" inputMode="decimal" min={0} max={88} step={1} value={s.vpf}
                  onChange={(e) => set({ vpf: Math.max(0, Math.min(88, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
          </div>

          <div>
            <span className={styles.lab}>PF is worked out on</span>
            <div className={styles.seg} role="group" aria-label="PF wage base">
              {([["full", "Full basic + DA"], ["capped", `Capped at ${short(s.ceiling)}`]] as [PfBase, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={s.base === v} onClick={() => set({ base: v })}>{l}</button>
              ))}
            </div>
          </div>

          <div>
            <span className={styles.lab}>Wage ceiling <span className={styles.hint}>for EPS and capped PF</span></span>
            <div className={styles.seg} role="group" aria-label="Wage ceiling">
              {CEILINGS.map((c) => (
                <button key={c.v} type="button" aria-pressed={s.ceiling === c.v} onClick={() => set({ ceiling: c.v })}>
                  {c.label} <small>{c.note}</small>
                </button>
              ))}
            </div>
          </div>
        </form>

        <section className={styles.book} aria-live="polite">
          <div className={styles.bookHead}>
            <span>EPF passbook · estimate</span>
            <span className={styles.stamp}>Age {s.retire}</span>
          </div>
          <p className={styles.k}>Your PF at retirement</p>
          <div className={styles.big}>{inr(res.corpus)}</div>
          <p className={styles.sub}>after {years} {years === 1 ? "year" : "years"}, at {s.rate}% interest</p>

          {split.length > 0 && (
            <>
              <div className={styles.stack}>
                {split.map((x) => <i key={x.k} style={{ width: (x.v / res.corpus) * 100 + "%", background: x.c }} />)}
              </div>
              <ul className={styles.legend}>
                {split.map((x) => <li key={x.k} style={{ ["--c" as string]: x.c }}><span>{x.k}</span><b>{short(x.v)}</b></li>)}
              </ul>
            </>
          )}

          <h3>This month</h3>
          <table className={styles.ledger}>
            <tbody>
              <tr><td>You, 12%</td><td>{inr(f.you)}</td></tr>
              {f.vpf > 0 && <tr><td>Your VPF, {s.vpf}%</td><td>{inr(f.vpf)}</td></tr>}
              <tr><td>Employer to EPF</td><td>{inr(f.employer)}</td></tr>
              <tr className={styles.sumRow}><td>Into your PF account</td><td>{inr(monthlyIn)}</td></tr>
              <tr className={styles.epsRow}><td>Employer to EPS (pension), 8.33%</td><td>{inr(f.eps)}</td></tr>
            </tbody>
          </table>

          <div className={styles.pension}>
            <div>
              <span>EPS pension from age 58</span>
              <b>{res.pension > 0 ? `${inr(res.pension)}/mo` : "Needs 10 years"}</b>
            </div>
            <small>
              {res.pension > 0
                ? `${res.service} years of service × pay capped at ${short(s.ceiling)} ÷ 70${res.service > 35 ? " (35 years max)" : ""}.`
                : `You'd have ${res.service} years of service. EPS pension needs at least 10.`}
            </small>
          </div>

          {res.overTaxLimit && (
            <p className={styles.alert}>
              Your contributions go over {short(TAX_FREE_CONTRIB)} a year at some point, so interest on the extra is taxable each year.
            </p>
          )}
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.chartSec}`}>
        <h2>How it builds up</h2>
        <div className={styles.legendRow}>
          <span style={{ ["--c" as string]: "var(--olive)" }}>You</span>
          <span style={{ ["--c" as string]: "var(--mustard)" }}>Employer</span>
          <span style={{ ["--c" as string]: "var(--sage)" }}>Interest{s.balance > 0 ? " + starting balance" : ""}</span>
        </div>
        <div className={styles.bars} role="img" aria-label="PF balance by age, split into your money, employer money and interest">
          {bars.map((b, i) => (
            <button key={b.age} type="button" aria-label={`Age ${b.age}`} className={picked === i ? styles.on : ""} onClick={() => setPicked(i)}>
              <span style={{ height: b.other + "%", background: "var(--sage)" }} />
              <span style={{ height: b.emp + "%", background: "var(--mustard)" }} />
              <span style={{ height: b.you + "%", background: "var(--olive)" }} />
            </button>
          ))}
        </div>
        <div className={styles.axis}><span>Age {s.age + 1}</span><span>Age {s.retire}</span></div>
        <p className={styles.tip}>
          {pickedRow
            ? `At ${pickedRow.age}: balance ${inr(pickedRow.balance)}, interest that year ${inr(pickedRow.interest)}`
            : "Tap a bar to see that year. By the end, interest is usually the biggest part."}
        </p>
      </section>

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Year by year</h2>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Age</th><th>Basic + DA</th><th>You</th><th>Employer</th><th>Interest</th><th>Balance</th></tr></thead>
            <tbody>
              {res.rows.map((r, i) => (
                <tr key={r.year} className={picked === i ? styles.on : ""} onClick={() => setPicked(i)}>
                  <td>{r.age}</td><td>{inr(r.basic)}/mo</td><td>{inr(r.you)}</td><td>{inr(r.employer)}</td><td>{inr(r.interest)}</td><td>{inr(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Interest is 8.25%</b> for FY 2025-26, the same as the year before. It&apos;s set every year, so long projections are estimates.</li>
          <li><b>Where your employer&apos;s 12% goes:</b> 8.33% of wages up to the ceiling goes to EPS for your pension, and only the rest reaches your PF account.</li>
          <li><b>Wage ceiling:</b> reports say it rose from ₹15,000 to ₹25,000 from 17 September 2026, which raises EPS contributions and the maximum pension. Check your payslip or the EPFO site to confirm which applies to you.</li>
          <li><b>VPF</b> lets you put in more than 12% at the same interest rate. Your employer doesn&apos;t match it.</li>
          <li><b>Tax:</b> PF is tax-free at withdrawal after 5 years of service. Interest on your own contributions above ₹2.5 lakh a year is taxable, and employer PF, NPS and superannuation above ₹7.5 lakh a year in total is taxed as salary.</li>
          <li><b>EPS pension</b> starts at 58 (reduced if taken from 50) and needs 10 years of service. Service across jobs adds up if you transfer your PF.</li>
        </ul>
        <small>This is an estimate. Actual interest is credited once a year at the rate EPFO declares, and pay rises won&apos;t be the same every year.</small>
      </section>
    </div>
  );
}
