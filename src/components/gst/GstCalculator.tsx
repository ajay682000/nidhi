"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./gst.module.css";
import { GST_DEFAULTS, GST_SLABS, calcGst, inr2, type GstInputs, type GstMode, type Supply } from "@/lib/gst";

const KEY = "gst-calc-v1";
const fmtRate = (r: number) => (Number.isInteger(r) ? String(r) : String(+r.toFixed(3))) + "%";

export default function GstCalculator() {
  const [s, setS] = useState<GstInputs>(GST_DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...GST_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<GstInputs>) => { setS((p) => ({ ...p, ...patch })); setCopied(false); };
  const res = useMemo(() => calcGst(s), [s]);
  const half = fmtRate(s.rate / 2);
  const slab = GST_SLABS.find((x) => x.rate === s.rate);

  const switchMode = (mode: GstMode) => {
    if (mode === s.mode) return;
    // carry the scenario across: the old result becomes the new input
    set({ mode, amt: Math.round((mode === "remove" ? res.total : res.base) * 100) / 100 });
  };

  const copy = async () => {
    const lines = [
      `Amount before GST: ${inr2(res.base)}`,
      ...(s.supply === "intra"
        ? [`CGST @ ${half}: ${inr2(res.cgst)}`, `SGST @ ${half}: ${inr2(res.sgst)}`]
        : [`IGST @ ${fmtRate(s.rate)}: ${inr2(res.igst)}`]),
      `Total GST: ${inr2(res.tax)}`,
      `Total amount: ${inr2(res.total)}`,
    ];
    try { await navigator.clipboard.writeText(lines.join("\n")); setCopied(true); } catch {}
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>GST calculator</h1>
          <p>Add GST to a price, or pull the GST out of a price that already includes it. With the CGST and SGST split, or IGST for sales between states.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.modes} role="tablist" aria-label="Calculation">
            <button type="button" role="tab" aria-selected={s.mode === "add"} onClick={() => switchMode("add")}>
              <b>+ Add GST</b><span>Price is before tax</span>
            </button>
            <button type="button" role="tab" aria-selected={s.mode === "remove"} onClick={() => switchMode("remove")}>
              <b>− Remove GST</b><span>Price already includes tax</span>
            </button>
          </div>

          <div>
            <label className={styles.lab} htmlFor="gst-amt">{s.mode === "add" ? "Amount before GST" : "Amount including GST"}</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="gst-amt" type="number" inputMode="decimal" min={0} step="any" value={s.amt}
                onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
            </div>
          </div>

          <div>
            <span className={styles.lab}>GST rate</span>
            <div className={styles.slabs} role="group" aria-label="GST rate">
              {GST_SLABS.map((x) => (
                <button key={x.rate} type="button" aria-pressed={s.rate === x.rate} onClick={() => set({ rate: x.rate })}>{x.label}</button>
              ))}
            </div>
            <div className={styles.custom}>
              <label htmlFor="gst-rate">Other rate</label>
              <div className={styles.unit}>
                <input id="gst-rate" type="number" inputMode="decimal" min={0} max={100} step="any" value={s.rate}
                  onChange={(e) => set({ rate: Math.max(0, Math.min(100, +e.target.value || 0)) })} />
                <span>%</span>
              </div>
            </div>
            <p className={styles.slabNote}>{slab ? slab.note : "Custom rate, for older invoices or cess."}</p>
          </div>

          <div>
            <span className={styles.lab}>Where is it sold?</span>
            <div className={styles.seg} role="group" aria-label="Type of supply">
              <button type="button" aria-pressed={s.supply === "intra"} onClick={() => set({ supply: "intra" as Supply })}>Within the state</button>
              <button type="button" aria-pressed={s.supply === "inter"} onClick={() => set({ supply: "inter" as Supply })}>To another state</button>
            </div>
            <p className={styles.slabNote}>{s.supply === "intra" ? "Split equally into CGST (centre) and SGST (state)." : "Charged as one IGST, collected by the centre."}</p>
          </div>
        </form>

        <section className={styles.display} aria-live="polite">
          <div className={styles.screen}>
            <p className={styles.k}>{s.mode === "add" ? "Total with GST" : "Price before GST"}</p>
            <div className={styles.big}>{inr2(s.mode === "add" ? res.total : res.base)}</div>
            <p className={styles.sub}>GST at {fmtRate(s.rate)}: <b>{inr2(res.tax)}</b></p>
          </div>

          <dl className={styles.lines}>
            <div><dt>Amount before GST</dt><dd>{inr2(res.base)}</dd></div>
            {s.supply === "intra" ? (
              <>
                <div className={styles.taxLine}><dt>CGST @ {half}</dt><dd>{inr2(res.cgst)}</dd></div>
                <div className={styles.taxLine}><dt>SGST @ {half}</dt><dd>{inr2(res.sgst)}</dd></div>
              </>
            ) : (
              <div className={styles.taxLine}><dt>IGST @ {fmtRate(s.rate)}</dt><dd>{inr2(res.igst)}</dd></div>
            )}
            <div><dt>Total GST</dt><dd>{inr2(res.tax)}</dd></div>
            <div className={styles.grand}><dt>Total amount</dt><dd>{inr2(res.total)}</dd></div>
          </dl>

          <div className={styles.split} role="img" aria-label={`Price ${inr2(res.base)}, GST ${inr2(res.tax)}`}>
            <i style={{ width: (res.total ? (res.base / res.total) * 100 : 100) + "%" }} />
          </div>
          <div className={styles.key}>
            <span style={{ ["--c" as string]: "var(--violet-hi)" }}>Price {res.total ? ((res.base / res.total) * 100).toFixed(1) : "100"}%</span>
            <span style={{ ["--c" as string]: "var(--lime)" }}>GST {res.total ? ((res.tax / res.total) * 100).toFixed(1) : "0"}%</span>
          </div>

          <button type="button" className={styles.copy} onClick={copy}>{copied ? "Copied ✓" : "Copy breakdown"}</button>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>{inr2(s.amt)} at every rate</h2>
        <p className={styles.hint}>{s.mode === "add" ? "Treating the amount as the price before GST." : "Treating the amount as the price including GST."} Tap a row to use that rate.</p>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Rate</th><th>Before GST</th><th>GST</th><th>Total</th><th className={styles.wide}>Used for</th></tr></thead>
            <tbody>
              {GST_SLABS.map((x) => {
                const r = calcGst({ ...s, rate: x.rate });
                return (
                  <tr key={x.rate} className={s.rate === x.rate ? styles.on : ""} onClick={() => set({ rate: x.rate })}>
                    <td>{x.label}</td><td>{inr2(r.base)}</td><td>{inr2(r.tax)}</td><td>{inr2(r.total)}</td><td className={styles.wide}>{x.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Add GST:</b> GST = amount × rate ÷ 100. Total = amount + GST.</li>
          <li><b>Remove GST:</b> price before GST = amount × 100 ÷ (100 + rate). For 18%, divide by 1.18. Don&apos;t just take 18% off; that gives the wrong answer.</li>
          <li><b>CGST + SGST or IGST:</b> a sale within a state splits the tax half and half between the centre and the state. A sale to another state carries the full rate as IGST.</li>
          <li><b>Slabs changed in September 2025.</b> The old 12% and 28% slabs were folded into 5% and 18%, with a 40% rate for luxury and sin goods. Check the current rate for your specific item or service (HSN/SAC code).</li>
          <li><b>MRP includes GST.</b> Prices printed on packaged goods already include tax, so use &quot;Remove GST&quot; to see the tax in them.</li>
        </ul>
        <small>Figures are rounded to the paisa. Invoices may round GST to the nearest rupee. Some goods also carry a compensation cess on top of GST, which this doesn&apos;t include.</small>
      </section>
    </div>
  );
}
