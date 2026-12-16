"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./ssy.module.css";
import { inr, short } from "@/lib/ppf";
import {
  DEPOSIT_YEARS, SSY_DEFAULTS, SSY_MAX, SSY_MIN, SSY_RATE, TERM_YEARS, calcSsy,
  type SsyFreq, type SsyInputs,
} from "@/lib/ssy";

const KEY = "ssy-calc-v1";
const PRESETS: Record<SsyFreq, number[]> = { yearly: [12000, 50000, 100000, 150000], monthly: [1000, 2500, 5000, 12500] };

export default function SsyCalculator() {
  const [s, setS] = useState<SsyInputs>(SSY_DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...SSY_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<SsyInputs>) => { setS((p) => ({ ...p, ...patch })); setPicked(null); };
  const res = useMemo(() => calcSsy(s), [s]);
  const fy = (y: number) => res.rows[y - 1]?.fy ?? "";

  const bars = useMemo(() => {
    const top = res.maturity || 1;
    const out: { y: number; dep: number; int: number }[] = [];
    let dep = 0;
    for (const r of res.rows) {
      dep += r.deposit;
      out.push({ y: r.year, dep: (dep / top) * 100, int: ((r.balance - dep) / top) * 100 });
    }
    return out;
  }, [res]);
  const pr = picked != null ? res.rows[picked] : null;

  const steps = [
    { tag: "Open", age: s.age, when: `FY ${fy(1)}`, text: "Account opened. First deposit." },
    { tag: "Last deposit", age: s.age + DEPOSIT_YEARS - 1, when: `FY ${fy(DEPOSIT_YEARS)}`, text: `Balance ${short(res.rows[DEPOSIT_YEARS - 1].balance)}. Interest keeps adding after this.` },
    ...(res.withdraw18 ? [{ tag: "Education", age: 18, when: `FY ${res.withdraw18.fy}`, text: `Can take out up to ${short(res.withdraw18.amount)} (50%) for higher studies.` }] : []),
    { tag: "Maturity", age: s.age + TERM_YEARS, when: `FY ${fy(TERM_YEARS)}`, text: `Receives ${short(res.maturity)}, all tax-free.` },
  ];

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Sukanya Samriddhi <span>calculator</span></h1>
          <p>See what a Sukanya Samriddhi account grows to for your daughter: deposits for 15 years, maturity at 21 years, and tax-free at every step.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <span className={styles.lab}>I&apos;ll deposit</span>
            <div className={styles.seg} role="group" aria-label="How often you deposit">
              {(["yearly", "monthly"] as SsyFreq[]).map((f) => (
                <button key={f} type="button" aria-pressed={s.freq === f}
                  onClick={() => set({ freq: f, amount: f === "monthly" ? Math.round(Math.min(s.amount, SSY_MAX) / 12) : Math.min(SSY_MAX, s.amount * 12) })}>
                  {f === "yearly" ? "Once a year" : "Every month"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="ssy-amt">Amount {s.freq === "yearly" ? "a year" : "a month"}</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="ssy-amt" type="number" inputMode="numeric" min={0} step={s.freq === "yearly" ? 1000 : 100} value={s.amount}
                onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {PRESETS[s.freq].map((v) => (
                <button key={v} type="button" aria-pressed={s.amount === v} onClick={() => set({ amount: v })}>{short(v)}</button>
              ))}
            </div>
            {res.capped && <p className={styles.warn}>The limit is {inr(SSY_MAX)} a year, so only that much is counted.</p>}
            {res.belowMin && <p className={styles.warn}>The minimum is {inr(SSY_MIN)} a year.</p>}
          </div>

          <div>
            <label className={styles.lab} htmlFor="ssy-age">Her age when the account opens <b className={styles.ageVal}>{s.age === 0 ? "under 1" : `${s.age} ${s.age === 1 ? "year" : "years"}`}</b></label>
            <input id="ssy-age" className={styles.range} type="range" min={0} max={10} step={1} value={s.age}
              style={{ ["--p" as string]: (s.age / 10) * 100 + "%" }}
              onChange={(e) => set({ age: +e.target.value })} />
            <div className={styles.ticks}><span>Newborn</span><span>10 years (last chance)</span></div>
          </div>

          <div className={styles.two}>
            <div>
              <label className={styles.lab} htmlFor="ssy-year">First year</label>
              <select id="ssy-year" className={styles.plain} value={s.startYear} onChange={(e) => set({ startYear: +e.target.value })}>
                {Array.from({ length: 16 }, (_, i) => 2016 + i).map((y) => <option key={y} value={y}>FY {y}-{String((y + 1) % 100).padStart(2, "0")}</option>)}
              </select>
            </div>
            <div>
              <label className={styles.lab} htmlFor="ssy-rate">Interest</label>
              <div className={styles.unit}>
                <input id="ssy-rate" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rate}
                  onChange={(e) => set({ rate: Math.max(0, Math.min(15, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
          </div>
          {s.rate !== SSY_RATE && <button type="button" className={styles.reset} onClick={() => set({ rate: SSY_RATE })}>Use the current rate ({SSY_RATE}%)</button>}
        </form>

        <section className={styles.card} aria-live="polite">
          <p className={styles.k}>At maturity, when she&apos;s {s.age + TERM_YEARS}</p>
          <div className={styles.big}>{inr(res.maturity)}</div>
          <p className={styles.sub}>in FY {fy(TERM_YEARS)} · {res.deposited > 0 ? `${(res.maturity / res.deposited).toFixed(1)}× what you put in` : "add a deposit to start"}</p>

          <div className={styles.split}>
            <div className={styles.dep}><span>You deposit</span><b>{short(res.deposited)}</b><small>{inr(res.yearly)} a year × {DEPOSIT_YEARS} years</small></div>
            <div className={styles.int}><span>Interest earned</span><b>{short(res.interest)}</b><small>at {s.rate}% a year</small></div>
          </div>
          {res.maturity > 0 && (
            <div className={styles.bar} aria-hidden>
              <i style={{ width: (res.deposited / res.maturity) * 100 + "%" }} />
            </div>
          )}

          <ul className={styles.perks}>
            <li><b>Tax-free:</b> deposits, interest and maturity (EEE)</li>
            <li><b>80C deduction</b> on deposits, in the old tax regime</li>
            <li><b>Government-backed</b>, with the rate reviewed every quarter</li>
          </ul>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.journey}`}>
        <h2>Her journey</h2>
        <ol className={styles.steps}>
          {steps.map((st) => (
            <li key={st.tag}>
              <span className={styles.dot}>{st.age}</span>
              <div>
                <b>{st.tag}</b> <small>age {st.age} · {st.when}</small>
                <p>{st.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${styles.wrap} ${styles.chartSec}`}>
        <h2>Year by year</h2>
        <div className={styles.legend}>
          <span style={{ ["--c" as string]: "var(--coral)" }}>Your deposits</span>
          <span style={{ ["--c" as string]: "var(--mint)" }}>Interest</span>
        </div>
        <div className={styles.chartWrap}>
          <div className={styles.phase} style={{ width: (DEPOSIT_YEARS / TERM_YEARS) * 100 + "%" }}><span>Deposit for 15 years</span></div>
          <div className={styles.phase2}><span>Just grows</span></div>
          <div className={styles.bars} role="img" aria-label={`Balance grows to ${short(res.maturity)} over 21 years`}>
            {bars.map((b, i) => (
              <button key={b.y} type="button" aria-label={`Year ${b.y}`} className={picked === i ? styles.on : ""} onClick={() => setPicked(i)}>
                <span style={{ height: b.int + "%", background: "var(--mint)" }} />
                <span style={{ height: b.dep + "%", background: "var(--coral)" }} />
              </button>
            ))}
          </div>
        </div>
        <p className={styles.tip}>
          {pr ? `Year ${pr.year} (FY ${pr.fy}), she's ${pr.age}: balance ${inr(pr.balance)}, interest that year ${inr(pr.interest)}`
            : "Tap a bar to see that year."}
        </p>

        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>FY</th><th>Age at year end</th><th>Deposit</th><th>Interest</th><th>Balance</th></tr></thead>
            <tbody>
              {res.rows.map((r, i) => (
                <tr key={r.year} className={`${picked === i ? styles.on : ""} ${r.year === DEPOSIT_YEARS ? styles.lastDep : ""}`} onClick={() => setPicked(i)}>
                  <td>{r.year}</td><td>{r.fy}</td><td>{r.age}</td><td>{r.deposit ? inr(r.deposit) : "—"}</td><td>{inr(r.interest)}</td><td>{inr(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Who can open:</b> a parent or guardian, for a girl under 10. One account per girl, and up to two daughters per family (three with twins or triplets).</li>
          <li><b>Deposits:</b> ₹250 to ₹1.5 lakh each financial year, for 15 years from opening. Miss the ₹250 minimum and the account is marked inactive until you pay ₹50 a year as a penalty.</li>
          <li><b>Deposit by the 5th:</b> interest is worked out on the lowest balance between the 5th and the end of each month. A yearly deposit made by 5 April earns interest for the whole year.</li>
          <li><b>Interest is 8.2%</b> for October–December 2026, the same since early 2024. The government reviews it every quarter, so long projections are estimates.</li>
          <li><b>Withdrawals:</b> once she turns 18 or passes Class 10, up to 50% of the previous year&apos;s balance can be taken for higher education. The account can also close at 18 for her marriage.</li>
          <li><b>Maturity:</b> 21 years from opening. The money is paid to her.</li>
        </ul>
        <small>This is an estimate. Check the latest rate at a post office or your bank.</small>
      </section>
    </div>
  );
}
