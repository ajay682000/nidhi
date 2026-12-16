"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./hra.module.css";
import { inr } from "@/lib/ppf";
import { HRA_DEFAULTS, METRO_CITIES, OTHER_CITY, calcHra, type HraInputs, type Period } from "@/lib/hra";

const KEY = "hra-calc-v1";
const SLABS = [5, 20, 30];

export default function HraCalculator() {
  const [s, setS] = useState<HraInputs>(HRA_DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...HRA_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<HraInputs>) => setS((p) => ({ ...p, ...patch }));
  const res = useMemo(() => calcHra(s), [s]);
  const per = s.period === "m" ? "a month" : "a year";
  const top = Math.max(1, ...res.rules.map((r) => r.value));
  const spanText = s.period === "m" ? (s.months === 12 ? "for the year" : `for ${s.months} months`) : "for the year";

  const switchPeriod = (period: Period) => {
    if (period === s.period) return;
    const f = period === "y" ? s.months : 1 / 12;
    const r = (v: number) => Math.round(v * f);
    set({ period, basic: r(s.basic), da: r(s.da), hra: r(s.hra), rent: r(s.rent), months: period === "m" ? 12 : s.months });
  };

  const field = (key: "basic" | "da" | "hra" | "rent", label: string, hint: string) => (
    <div>
      <label className={styles.lab} htmlFor={`hra-${key}`}>{label} <span className={styles.hint}>{hint}</span></label>
      <div className={styles.money}>
        <span>₹</span>
        <input id={`hra-${key}`} type="number" inputMode="numeric" min={0} step={500} value={s[key]}
          onChange={(e) => set({ [key]: Math.max(0, +e.target.value || 0) } as Partial<HraInputs>)} />
      </div>
    </div>
  );

  // what to tell the user about their rent
  const tip = (() => {
    if (res.hraY === 0) return "You haven't entered any HRA. Without HRA in your salary, look at section 80GG instead, which allows up to ₹60,000 a year for rent.";
    if (res.limiting === "rent") {
      const gap = res.bestRent - res.rentY;
      return `Your rent is what limits the exemption. Paying up to ${inr(gap / (s.period === "m" ? s.months : 1))} more ${per} in rent would raise it, until the exemption reaches ${inr(res.maxExempt)}.`;
    }
    if (res.limiting === "hra") return "You're getting the full HRA exempted. Paying more rent won't increase the exemption.";
    return `The ${res.metro ? "50%" : "40%"} of salary limit applies. More rent won't increase the exemption; a higher basic salary would.`;
  })();

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>HRA calculator</h1>
          <p>Find out how much of your house rent allowance is tax-free, which rule limits it, and how much tax it saves. Updated for the FY 2026-27 city list.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.row2}>
            <div>
              <span className={styles.lab}>Amounts are</span>
              <div className={styles.seg} role="group" aria-label="Amounts entered per">
                <button type="button" aria-pressed={s.period === "m"} onClick={() => switchPeriod("m")}>Monthly</button>
                <button type="button" aria-pressed={s.period === "y"} onClick={() => switchPeriod("y")}>Yearly</button>
              </div>
            </div>
            {s.period === "m" && (
              <div>
                <label className={styles.lab} htmlFor="hra-months">Months renting</label>
                <input id="hra-months" className={styles.plain} type="number" inputMode="numeric" min={1} max={12} value={s.months}
                  onChange={(e) => set({ months: Math.max(1, Math.min(12, Math.round(+e.target.value) || 1)) })} />
              </div>
            )}
          </div>

          {field("basic", "Basic salary", per)}
          {field("da", "Dearness allowance", `${per}, if it counts for retirement`)}
          {field("hra", "HRA received", per)}
          {field("rent", "Rent you pay", per)}

          <div>
            <label className={styles.lab} htmlFor="hra-city">City you live in</label>
            <select id="hra-city" className={styles.plain} value={s.city} onChange={(e) => set({ city: e.target.value })}>
              {METRO_CITIES.map((c) => <option key={c} value={c}>{c} (50%)</option>)}
              <option value={OTHER_CITY}>Any other city (40%)</option>
            </select>
            <p className={styles.under}>Only the city limits count, not suburbs or satellite towns like Gurugram, Noida or Thane.</p>
          </div>
        </form>

        <section className={styles.results} aria-live="polite">
          <div className={styles.hero}>
            <div>
              <p className={styles.k}>Tax-free HRA {spanText}</p>
              <div className={styles.big}>{inr(res.exempt)}</div>
              <p className={styles.sub}>Taxable HRA: <b>{inr(res.taxable)}</b> of {inr(res.hraY)} received</p>
            </div>
            <div className={styles.house} aria-hidden="true">
              <svg viewBox="0 0 100 100">
                <path d="M10 48 L50 12 L90 48" className={styles.roof} />
                <rect x="20" y="46" width="60" height="44" rx="3" className={styles.walls} />
                <rect x="20" y={46 + 44 * (1 - (res.hraY ? res.exempt / res.hraY : 0))} width="60" height={44 * (res.hraY ? res.exempt / res.hraY : 0)} className={styles.fill} />
                <rect x="43" y="66" width="14" height="24" rx="2" className={styles.door} />
              </svg>
              <span>{res.hraY ? Math.round((res.exempt / res.hraY) * 100) : 0}% tax-free</span>
            </div>
          </div>

          <div className={styles.rules}>
            <h2>The three limits</h2>
            <p className={styles.hint}>The exemption is whichever of these is lowest.</p>
            {res.rules.map((r) => {
              const on = r.key === res.limiting;
              return (
                <div key={r.key} className={`${styles.rule} ${on ? styles.on : ""}`}>
                  <div className={styles.ruleTop}>
                    <span>{r.label}</span>
                    <b>{inr(r.value)}</b>
                  </div>
                  <div className={styles.track}><i style={{ width: (r.value / top) * 100 + "%" }} /></div>
                  {on && <em>Lowest, so this is your exemption</em>}
                </div>
              );
            })}
            <p className={styles.salaryNote}>Salary for this rule (basic + DA) {spanText}: {inr(res.salary)}</p>
          </div>

          <div className={styles.tip}><b>Tip:</b> {tip}</div>

          <div className={styles.save}>
            <div>
              <span className={styles.lab}>Your tax slab <span className={styles.hint}>old regime</span></span>
              <div className={styles.seg} role="group" aria-label="Tax slab">
                {SLABS.map((t) => <button key={t} type="button" aria-pressed={s.slab === t} onClick={() => set({ slab: t })}>{t}%</button>)}
              </div>
            </div>
            <div className={styles.saved}>
              <span>Tax saved</span>
              <b>{inr(res.taxSaved)}</b>
              <small>incl. 4% cess</small>
            </div>
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Old regime only.</b> HRA exemption isn&apos;t available in the new tax regime. Use the income tax calculator to see which regime suits you.</li>
          <li><b>Eight cities get 50% from FY 2026-27:</b> Delhi, Mumbai, Kolkata and Chennai, now joined by Bengaluru, Hyderabad, Pune and Ahmedabad. Everywhere else is 40%. For FY 2025-26 only the first four count.</li>
          <li><b>&quot;Salary&quot;</b> here means basic pay plus DA that counts for retirement benefits (and commission as a fixed % of turnover). It&apos;s worked out only for the months you actually paid rent.</li>
          <li><b>Proof:</b> keep rent receipts and the rental agreement. If rent is over ₹1 lakh a year, your employer needs your landlord&apos;s PAN.</li>
          <li><b>Paying rent to parents</b> is allowed if they own the house and declare the rent as income. You can&apos;t claim HRA for a house you own and live in.</li>
          <li><b>No HRA in your salary?</b> Section 80GG allows a deduction of up to ₹5,000 a month for rent, with its own conditions.</li>
        </ul>
        <small>This is an estimate, not tax advice. Your employer works out the final exemption from the documents you submit.</small>
      </section>
    </div>
  );
}
