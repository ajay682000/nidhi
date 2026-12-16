"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./emi.module.css";
import { inr, short } from "@/lib/ppf";
import { NOCOST_DEFAULTS, NOCOST_TENURES, calcNoCost, type NoCostInputs } from "@/lib/emi";

const KEY = "emi-nocost-v1";

export default function NoCostEmi() {
  const [s, setS] = useState<NoCostInputs>(NOCOST_DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...NOCOST_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<NoCostInputs>) => setS((p) => ({ ...p, ...patch }));
  const res = useMemo(() => calcNoCost(s), [s]);
  const num = (v: string, max: number) => Math.max(0, Math.min(max, +v || 0));

  return (
    <>
      <div className={styles.wrap}>
        <form className={styles.panel} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.cols}>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="nc-price">Product price <b>{short(s.price)}</b></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="nc-price" type="number" inputMode="numeric" min={0} step={500} value={s.price}
                  onChange={(e) => set({ price: num(e.target.value, 1e8) })} />
              </div>
              <input type="range" min={1000} max={300000} step={500} aria-label="Product price slider"
                value={Math.min(300000, Math.max(1000, s.price))} onChange={(e) => set({ price: +e.target.value })} />
              <div className={styles.scale}><span>₹1K</span><span>₹3 L</span></div>
            </div>

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="nc-months">Tenure <b>{s.months} months</b></label>
              <input id="nc-months" type="number" inputMode="numeric" min={1} max={60} value={s.months}
                onChange={(e) => set({ months: Math.max(1, num(e.target.value, 60)) })} />
              <div className={styles.presets} style={{ border: 0, padding: 0, margin: "10px 0 0" }}>
                {NOCOST_TENURES.map((m) => (
                  <button key={m} type="button" aria-pressed={s.months === m} onClick={() => set({ months: m })}>{m} mo</button>
                ))}
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="nc-rate">Bank&apos;s interest rate <b>{s.rate}% a year</b></label>
              <div className={styles.unit}>
                <input id="nc-rate" type="number" inputMode="decimal" min={0} max={48} step={0.5} value={s.rate}
                  onChange={(e) => set({ rate: num(e.target.value, 48) })} />
                <span>%</span>
              </div>
              <input type="range" min={10} max={24} step={0.5} aria-label="Bank interest rate slider"
                value={Math.min(24, Math.max(10, s.rate))} onChange={(e) => set({ rate: +e.target.value })} />
              <div className={styles.scale}><span>10%</span><span>24%</span></div>
            </div>
          </div>

          <div className={styles.more}>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="nc-fee">Processing fee <span className={styles.hint}>before GST</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="nc-fee" type="number" inputMode="numeric" min={0} step={1} value={s.fee}
                  onChange={(e) => set({ fee: num(e.target.value, 1e6) })} />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="nc-gst">GST <span className={styles.hint}>on interest and fee</span></label>
              <div className={styles.unit}>
                <input id="nc-gst" type="number" inputMode="decimal" min={0} max={28} step={1} value={s.gst}
                  onChange={(e) => set({ gst: num(e.target.value, 28) })} />
                <span>%</span>
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="nc-cash">Discount if you pay in full <span className={styles.hint}>optional</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="nc-cash" type="number" inputMode="numeric" min={0} step={100} value={s.cashDisc}
                  onChange={(e) => set({ cashDisc: num(e.target.value, 1e8) })} />
              </div>
            </div>
          </div>
        </form>
      </div>

      <section className={styles.band} aria-live="polite">
        <div className={`${styles.wrap} ${styles.bandIn}`}>
          <div className={styles.emiBox}>
            <p className={styles.k}>No Cost EMI</p>
            <div className={styles.big}>{inr(res.emi)}</div>
            <p className={styles.sub}>a month for {s.months} months, plus GST on interest</p>
          </div>
          <dl className={styles.stats}>
            <div><dt>Product price</dt><dd>{inr(s.price)}</dd></div>
            <div><dt>Upfront discount</dt><dd>{inr(res.discount)}</dd></div>
            <div><dt>You actually pay</dt><dd>{inr(res.totalPaid)}</dd></div>
            <div><dt>Hidden cost</dt><dd className={styles.sand}>{inr(res.extra)}</dd></div>
          </dl>
        </div>
      </section>

      <div className={styles.wrap}>
        <div className={styles.saving}>
          {res.vsFull <= 0.5 ? (
            <><b>Truly no cost.</b> With no GST on interest and no fee, you pay exactly the price.</>
          ) : s.cashDisc > 0 ? (
            <><b>Not quite free.</b> Paying in full costs {inr(res.payInFull)}. No Cost EMI costs {inr(res.totalPaid)}, which is {inr(res.vsFull)} more, like a loan at about <b>{res.effRate.toFixed(1)}% a year</b>.</>
          ) : (
            <><b>Not quite free.</b> You pay {inr(res.extra)} over the price: {inr(res.gstTotal)} GST on the bank&apos;s interest and {inr(res.feeTotal)} processing fee with GST. That&apos;s like a loan at about <b>{res.effRate.toFixed(1)}% a year</b>.</>
          )}
        </div>
      </div>

      <section className={`${styles.wrap} ${styles.chartSec}`}>
        <h2>How &quot;no cost&quot; works</h2>
        <div className={styles.receipt}>
          <div><span>Product price</span><b>{inr(s.price)}</b></div>
          <div className={styles.minus}><span>No Cost EMI discount from the seller</span><b>− {inr(res.discount)}</b></div>
          <div className={styles.subtotal}><span>Amount the bank lends you</span><b>{inr(res.loan)}</b></div>
          <div><span>Interest the bank charges at {s.rate}%</span><b>+ {inr(res.interest)}</b></div>
          <div className={styles.subtotal}><span>Your EMIs add up to</span><b>{inr(res.emi * s.months)}</b></div>
          <div className={styles.cost}><span>GST on interest ({s.gst}%)</span><b>+ {inr(res.gstTotal)}</b></div>
          <div className={styles.cost}><span>Processing fee incl. GST</span><b>+ {inr(res.feeTotal)}</b></div>
          <div className={styles.total}><span>Total you pay</span><b>{inr(res.totalPaid)}</b></div>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Month by month</h2>
        <p className={styles.hint}>GST on interest is usually billed with each EMI on your card statement.</p>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Month</th><th>EMI</th><th>Principal</th><th>Interest</th><th>GST</th><th>You pay</th><th>Balance</th></tr></thead>
            <tbody>
              {res.rows.map((r) => (
                <tr key={r.n}>
                  <td>{r.n}</td><td>{inr(r.emi)}</td><td>{inr(r.principal)}</td><td>{inr(r.interest)}</td><td>{inr(r.gst)}</td><td>{inr(r.out)}</td><td>{inr(r.bal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>The interest isn&apos;t waived.</b> The seller knocks the interest off the price upfront, and the bank still charges it. The two cancel out, so your EMIs add up to the price.</li>
          <li><b>GST still applies.</b> Banks charge 18% GST on the interest part of every EMI. It shows up on your statement, not at checkout.</li>
          <li><b>Processing fee:</b> card issuers often charge a one-time fee (commonly ₹99–₹299) plus GST per EMI order.</li>
          <li><b>Lost discounts:</b> sellers often give a cash or instant discount only when you pay in full. Enter it above to compare fairly.</li>
          <li><b>Credit limit:</b> the whole price is blocked on your card limit and freed up as you pay each EMI.</li>
          <li><b>Closing early</b> can attract a foreclosure fee, and you may lose the upfront discount.</li>
        </ul>
        <small>This is an estimate. Banks differ in how they split interest across months, round GST and charge fees, so your statement can differ by a few rupees.</small>
      </section>
    </>
  );
}
