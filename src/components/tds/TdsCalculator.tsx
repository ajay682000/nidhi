"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import ResetButton from "@/components/theme/ResetButton";
import { CONTRACT_YEAR_LIMIT } from "@/lib/tds";
import { inr } from "@/lib/ppf";
import { GROUPED, fmtPct, useTds } from "./useTds";
import styles from "./tds.module.css";

export default function TdsCalculator() {
  const { s, set, reset, dirty, res, kind, pick, lab } = useTds();
  const receiver = s.payee === "ind" ? "you" : "the payee";

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>TDS <span>calculator</span></h1>
          <p>How much tax is deducted at source on interest, rent, fees, commission, winnings and property, at FY 2026-27 rates and limits.</p>
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.tabs} role="tablist" aria-label="Who is the payee">
          <button type="button" role="tab" aria-selected={s.payee === "ind"} onClick={() => set({ payee: "ind" })}>
            <b>Paid to a person</b><span>Individual or HUF</span>
          </button>
          <button type="button" role="tab" aria-selected={s.payee === "other"} onClick={() => set({ payee: "other" })}>
            <b>Paid to a business</b><span>Firm, company or others</span>
          </button>
        </div>
      </div>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.kinds}>
            <span className={styles.lab} style={{ marginBottom: 0 }}>What is the payment for?</span>
            {GROUPED.map((g) => (
              <div key={g.id} role="group" aria-label={g.label}>
                <h3>{g.label}</h3>
                <div className={styles.chips}>
                  {g.kinds.map((k) => (
                    <button key={k.id} type="button" aria-pressed={s.kind === k.id} onClick={() => pick(k.id)}><b>{k.sec}</b>{k.label}</button>
                  ))}
                </div>
              </div>
            ))}
            <p className={styles.kindNote}><b>Section {kind.sec}.</b> {kind.note}</p>
          </div>

          <div>
            <label className={styles.lab} htmlFor="td-amt">{lab.label} <span className={styles.hint}>{lab.hint}</span></label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="td-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amount}
                onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
            </div>
          </div>

          {kind.basis === "month" && (
            <div>
              <label className={styles.lab} htmlFor="td-m">Months of rent <span className={styles.hint}>in this financial year</span></label>
              <div className={styles.unit}>
                <input id="td-m" type="number" inputMode="numeric" min={1} max={12} value={s.months}
                  onChange={(e) => set({ months: Math.max(1, Math.min(12, Math.round(+e.target.value || 1))) })} />
                <span>months</span>
              </div>
            </div>
          )}
          {kind.basis === "contract" && (
            <div>
              <label className={styles.lab} htmlFor="td-tot">Total paid to them this year <span className={styles.hint}>including this bill</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="td-tot" type="number" inputMode="numeric" min={0} step={1000} value={s.total || ""} placeholder={String(s.amount)}
                  onChange={(e) => set({ total: Math.max(0, +e.target.value || 0) })} />
              </div>
              <p className={styles.under}>Over {inr(CONTRACT_YEAR_LIMIT)} in the year and every bill has TDS.</p>
            </div>
          )}
          {kind.basis === "property" && (
            <div>
              <label className={styles.lab} htmlFor="td-sdv">Stamp duty value <span className={styles.hint}>if higher than the price</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="td-sdv" type="number" inputMode="numeric" min={0} step={100000} value={s.total || ""} placeholder="Optional"
                  onChange={(e) => set({ total: Math.max(0, +e.target.value || 0) })} />
              </div>
            </div>
          )}

          <fieldset className={styles.box}>
            <legend>About the payee</legend>
            <label className={styles.check}>
              <input type="checkbox" checked={s.pan} onChange={(e) => set({ pan: e.target.checked })} />
              <span>Has given their PAN<small>Without it, TDS is at least 20%.</small></span>
            </label>
            {kind.id === "fd" && (
              <label className={styles.check}>
                <input type="checkbox" checked={s.senior} onChange={(e) => set({ senior: e.target.checked })} />
                <span>Senior citizen (60 or older)<small>The interest limit goes up to ₹1,00,000.</small></span>
              </label>
            )}
            {kind.form15 && (
              <label className={styles.check}>
                <input type="checkbox" checked={s.form15} onChange={(e) => set({ form15: e.target.checked })} />
                <span>Has given Form {s.senior && kind.id === "fd" ? "15H" : "15G / 15H"}<small>Allowed when the tax on your total income for the year is nil.</small></span>
              </label>
            )}
          </fieldset>
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter the amount to see the TDS.</p>
          ) : (
            <>
              <p className={styles.k}>TDS under {kind.sec}</p>
              <div className={styles.big}>{inr(res.tds)}</div>
              <p className={styles.sub}>{res.applies ? `${fmtPct(res.rate)} of ${inr(res.base)}.` : "No TDS on this."} {res.reason}</p>
              <span className={styles.stamp} data-on={res.applies || undefined}>{res.applies ? `TDS @ ${fmtPct(res.rate)}` : "No TDS"}</span>

              <div className={styles.split} role="img" aria-label={`${inr(res.net)} paid out, ${inr(res.tds)} deducted`}>
                <i data-k="net" style={{ flexGrow: Math.max(1, Math.round(res.net)) }} />
                {res.tds > 0 && <i data-k="tds" style={{ flexGrow: Math.round(res.tds) }} />}
              </div>
              <ul className={styles.legend} style={{ marginTop: 0 }}>
                <li><i className={styles.c1} /> Paid to {receiver}</li>
                <li><i className={styles.c2} /> Deducted and paid to the government</li>
              </ul>

              <dl className={styles.grid}>
                <div><dt>{kind.basis === "month" ? `Rent for ${s.months} month${s.months === 1 ? "" : "s"}` : kind.basis === "property" ? "Price" : "Amount due"}</dt><dd>{inr(res.gross)}</dd></div>
                <div><dt>TDS</dt><dd className={res.tds > 0 ? styles.neg : ""}>{inr(res.tds)}</dd></div>
                <div><dt>{kind.basis === "property" ? "Paid to the seller" : "Paid out after TDS"}</dt><dd>{inr(res.net)}</dd></div>
                <div><dt>Rate</dt><dd>{fmtPct(res.baseRate)} <small>{!s.pan && res.applies ? `, ${fmtPct(res.rate)} without PAN` : `limit ${inr(res.limit)}`}</small></dd></div>
                {kind.basis === "month" && res.applies && (
                  <div data-wide><dt>Each month</dt><dd>{inr(res.perMonth)} <small>{kind.id === "rentind" ? "deducted in one go, from the year's last rent or when you move out" : "deducted from each month's rent"}</small></dd></div>
                )}
              </dl>
              {res.applies && (
                <p className={styles.alert}>TDS isn&apos;t an extra tax. The payee sees it in Form 26AS and claims it against the tax on their income when they file their return, or gets it refunded.</p>
              )}
            </>
          )}
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>New law, same rates.</b> From 1 April 2026 the Income-tax Act, 2025 lists all TDS in one section (393). The rates and limits here carry over; the familiar 1961 section numbers are shown.</li>
          <li><b>When it&apos;s paid.</b> The payer deposits TDS by the 7th of the next month (30 April for March) and files a quarterly return. The payee gets Form 16A.</li>
          <li><b>Check Form 26AS or your AIS</b> to see every rupee deducted against your PAN, and claim it when you file your return.</li>
          <li><b>Form 15G / 15H</b> stop TDS on interest and dividends when your total income is under the taxable limit. 15H is for those 60 and older.</li>
          <li><b>Lower deduction certificate.</b> If TDS would be more than your actual tax, you can ask the tax department for a certificate for a lower rate.</li>
        </ul>
      </section>
    </div>
  );
}
