"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import ResetButton from "@/components/theme/ResetButton";
import { LIMITS } from "@/lib/tax";
import { inr, short } from "@/lib/ppf";
import type { InHandInputs, PfMode } from "@/lib/inhand";
import { BASIC_MODES, BASICS, CTCS, PART_COLORS, PF_OPTIONS, useInHand } from "./useInHand";
import styles from "./inhand.module.css";

type Key = "ctc" | "variable" | "pt" | "hra" | "c80" | "d80";

export default function InHandCalculator() {
  const { s, set, reset, dirty, res, regimeTip, parts, switchBasic, switchPt, basicShare, ptMax } = useInHand();
  const t = res.take;

  const money = (key: Key, label: string, hint: string, step = 1000, max?: number) => (
    <div>
      <label className={styles.lab} htmlFor={`ih-${key}`}>{label} <span className={styles.hint}>{hint}</span></label>
      <div className={styles.money}>
        <span>₹</span>
        <input id={`ih-${key}`} type="number" inputMode="numeric" min={0} max={max} step={step} value={s[key]}
          onChange={(e) => set({ [key]: Math.max(0, Math.min(max ?? Infinity, +e.target.value || 0)) } as Partial<InHandInputs>)} />
      </div>
    </div>
  );

  const slip: { label: string; m: number; neg?: boolean; total?: boolean }[] = [
    { label: "Gross salary", m: res.gross / 12 },
    { label: "Your PF", m: res.employeePf / 12, neg: true },
    { label: "Professional tax", m: res.pt / 12, neg: true },
    { label: "Income tax (TDS)", m: t.monthlyTax, neg: true },
    { label: "In-hand", m: t.monthly, total: true },
  ];

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>In-hand salary <span>calculator</span></h1>
          <p>Turn a CTC into the money that actually lands in your account each month, after PF, professional tax and income tax for FY 2026-27.</p>
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.tabs} role="tablist" aria-label="Tax regime">
          <button type="button" role="tab" aria-selected={s.regime === "new"} onClick={() => set({ regime: "new" })}>
            <b>New regime</b><span>Default · lower rates, few deductions</span>
          </button>
          <button type="button" role="tab" aria-selected={s.regime === "old"} onClick={() => set({ regime: "old" })}>
            <b>Old regime</b><span>HRA, 80C and 80D count</span>
          </button>
        </div>
      </div>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            {money("ctc", "Yearly CTC", "cost to company, with variable pay", 10000)}
            <p className={styles.under}>{s.ctc > 0 ? short(s.ctc) + " a year" : " "}</p>
            <div className={styles.chips}>
              {CTCS.map((c) => (
                <button key={c} type="button" aria-pressed={s.ctc === c} onClick={() => set({ ctc: c })}>{short(c).replace(".00", "")}</button>
              ))}
            </div>
          </div>

          <div>
            <span className={styles.lab} id="ih-basic-how">Basic salary <span className={styles.hint}>enter it as</span></span>
            <div className={styles.seg} role="group" aria-labelledby="ih-basic-how">
              {BASIC_MODES.map((m) => (
                <button key={m.id} type="button" aria-pressed={s.basicMode === m.id} onClick={() => switchBasic(m.id)}>{m.label}</button>
              ))}
            </div>
            {s.basicMode === "pct" ? (
              <>
                <div className={styles.inrow} style={{ marginTop: 12 }}>
                  <input type="range" min={10} max={70} step={1} aria-label="Basic salary percentage slider" value={Math.min(70, Math.max(10, s.basicPct))}
                    onChange={(e) => set({ basicPct: +e.target.value })} />
                  <div className={styles.unit}>
                    <input id="ih-basic" type="number" inputMode="decimal" min={0} max={100} step={1} value={s.basicPct} aria-label="Basic salary, % of CTC"
                      onChange={(e) => set({ basicPct: Math.max(0, Math.min(100, +e.target.value || 0)) })} />
                    <span>%</span>
                  </div>
                </div>
                <div className={styles.chips}>
                  {BASICS.map((b) => <button key={b} type="button" aria-pressed={s.basicPct === b} onClick={() => set({ basicPct: b })}>{b}%</button>)}
                </div>
                <p className={styles.under}>Basic: {inr(res.basic / 12)} a month, {inr(res.basic)} a year.</p>
              </>
            ) : (
              <>
                <div className={styles.money} style={{ marginTop: 12 }}>
                  <span>₹</span>
                  <input id="ih-basic" type="number" inputMode="numeric" min={0} step={s.basicMode === "m" ? 500 : 5000} value={s.basicAmt}
                    aria-label={`Basic salary ${s.basicMode === "m" ? "a month" : "a year"}`}
                    onChange={(e) => set({ basicAmt: Math.max(0, +e.target.value || 0) })} />
                </div>
                <p className={styles.under}>
                  {basicShare.toFixed(1)}% of your CTC{s.basicMode === "m" ? `, ${inr(res.basic)} a year` : `, ${inr(res.basic / 12)} a month`}.
                  {res.basic < (s.basicMode === "m" ? s.basicAmt * 12 : s.basicAmt) - 1 ? " Capped at your fixed pay." : " Your offer letter or pay slip shows it."}
                </p>
              </>
            )}
          </div>

          {money("variable", "Variable pay / bonus in the CTC", "a year, paid separately", 10000, s.ctc)}

          <div>
            <span className={styles.lab} id="ih-pf">Provident fund</span>
            <div className={styles.seg} role="group" aria-labelledby="ih-pf">
              {PF_OPTIONS.map((o) => (
                <button key={o.id} type="button" aria-pressed={s.pf === o.id} onClick={() => set({ pf: o.id as PfMode })}>{o.label}</button>
              ))}
            </div>
            <p className={styles.under}>You and your employer each put in {inr(res.employeePf / 12)} a month.</p>
          </div>

          <label className={styles.check}>
            <input type="checkbox" checked={s.gratuity} onChange={(e) => set({ gratuity: e.target.checked })} />
            <span>Gratuity is part of my CTC <small>4.81% of basic, paid only when you leave after 5 years</small></span>
          </label>

          <div>
            <label className={styles.lab} htmlFor="ih-pt">Professional tax <span className={styles.hint}>set by your state, at most ₹2,500 a year</span></label>
            <div className={styles.inrow}>
              <div className={styles.seg} role="group" aria-label="Professional tax period">
                <button type="button" aria-pressed={s.ptPeriod === "m"} onClick={() => switchPt("m")}>Monthly</button>
                <button type="button" aria-pressed={s.ptPeriod === "y"} onClick={() => switchPt("y")}>Yearly</button>
              </div>
              <div className={styles.unit} style={{ width: 150 }}>
                <input id="ih-pt" type="number" inputMode="numeric" min={0} max={ptMax} step={s.ptPeriod === "y" ? 100 : 10} value={s.pt}
                  onChange={(e) => set({ pt: Math.max(0, Math.min(ptMax, +e.target.value || 0)) })} />
                <span>₹</span>
              </div>
            </div>
            <p className={styles.under}>
              {s.ptPeriod === "y"
                ? "₹2,500 a year in Maharashtra and Karnataka, ₹2,400 in West Bengal; ₹0 in Delhi, UP, Haryana."
                : "₹200 in Karnataka, Maharashtra, West Bengal and most others; ₹0 in Delhi, UP, Haryana."}
            </p>
          </div>

          {s.regime === "old" && (
            <fieldset className={styles.old}>
              <legend>Old regime deductions</legend>
              {money("hra", "Tax-free HRA", "a year, from the HRA calculator", 1000)}
              {money("c80", "Other 80C", `PPF, ELSS, insurance; your PF of ${short(res.employeePf)} already counts`, 1000, LIMITS.c80)}
              {money("d80", "80D health insurance", "a year", 1000, LIMITS.d80)}
            </fieldset>
          )}
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter your CTC to see your in-hand salary.</p>
          ) : (
            <>
              <p className={styles.k}>In-hand every month</p>
              <div className={styles.big}>{inr(t.monthly)}</div>
              <p className={styles.sub}>
                {res.variable > 0 ? <>Plus {inr(t.bonusNet)} of variable pay after tax, when it&apos;s paid. </> : null}
                You keep <b>{Math.round(res.share * 100)}%</b> of your CTC.
              </p>

              <div className={styles.split} role="img"
                aria-label={parts.map((p) => `${p.label} ${inr(p.amount)}`).join(", ")}>
                {parts.map((p) => (
                  <i key={p.key} style={{ flexGrow: p.amount, background: PART_COLORS[p.key] }} title={`${p.label}: ${inr(p.amount)}`} />
                ))}
              </div>
              <ul className={styles.legend}>
                {parts.map((p) => (
                  <li key={p.key}>
                    <i style={{ background: PART_COLORS[p.key] }} />
                    <span>{p.label}</span>
                    <b>{short(p.amount)}</b>
                    <small>{Math.round((p.amount / res.ctc) * 100)}%</small>
                  </li>
                ))}
              </ul>

              <div className={styles.slip}>
                <table>
                  <thead><tr><th>Your pay slip</th><th>Monthly</th><th>Yearly</th></tr></thead>
                  <tbody>
                    {slip.map((r) => (
                      <tr key={r.label} className={r.total ? styles.total : ""}>
                        <td>{r.label}</td>
                        <td>{r.neg ? "− " : ""}{inr(r.m)}</td>
                        <td>{r.neg ? "− " : ""}{inr(r.m * 12)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className={styles.regimes}>
                {(s.regime === "new" ? [t, res.other] : [res.other, t]).map((r) => (
                  <button key={r.regime} type="button" aria-pressed={s.regime === r.regime} onClick={() => set({ regime: r.regime })}>
                    <span>{r.regime === "new" ? "New" : "Old"} regime{res.better === r.regime ? <em>Better</em> : null}</span>
                    <b>{inr(r.monthly)}</b>
                    <small>a month · tax {short(r.tax)} a year</small>
                  </button>
                ))}
              </div>
              <p className={styles.tip}>{regimeTip}</p>
            </>
          )}
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>CTC is not salary.</b> Your employer&apos;s PF and gratuity are in the CTC but never reach your account each month; gratuity only comes when you leave after 5 years.</li>
          <li><b>Tax is spread over the year.</b> Your employer deducts it as TDS in equal parts. The tax on a bonus is usually taken from the month it&apos;s paid.</li>
          <li><b>New regime:</b> ₹75,000 standard deduction and no tax up to ₹12 lakh of taxable income, thanks to the rebate. HRA, 80C and 80D don&apos;t count.</li>
          <li><b>Old regime:</b> ₹50,000 standard deduction, plus HRA, 80C (your PF counts here), 80D and professional tax.</li>
          <li><b>A higher basic</b> means more PF and gratuity, so a little less in-hand today and more savings later.</li>
          <li>This is an estimate. Meal cards, insurance premiums, NPS and other items on your slip can change the final figure.</li>
        </ul>
      </section>
    </div>
  );
}
