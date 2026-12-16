"use client";

import { useRef, useState } from "react";
import { fmtRate, useGst } from "@/components/gst/useGst";
import { clamp, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { GST_SLABS, calcGst, inr2, type GstInputs, type GstMode } from "@/lib/gst";
import shell from "@/components/three/shell3d.module.css";
import styles from "./gst3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "Add GST", d: "GST = amount × rate ÷ 100. Total = amount + GST." },
  { t: "Remove GST", d: "Price before GST = amount × 100 ÷ (100 + rate). For 18%, divide by 1.18. Taking 18% off gives the wrong answer." },
  { t: "CGST + SGST or IGST", d: "A sale within a state splits the tax half and half between the centre and the state. A sale to another state carries the full rate as IGST." },
  { t: "Slabs changed in September 2025", d: "The old 12% and 28% slabs were folded into 5% and 18%, with a 40% rate for luxury and sin goods. Check the rate for your item's HSN/SAC code." },
  { t: "MRP includes GST", d: "Prices printed on packaged goods already include tax, so use “Remove GST” to see the tax in them." },
];

type G = ReturnType<typeof useGst>;

/**
 * GST calculator for the 3D theme: its own UI. Scroll and a receipt prints out of a till, line
 * by line. Then the price is a block with the GST stacked on top: within a state that slab
 * splits into CGST and SGST halves; to another state it stays one IGST piece.
 * The maths and saved inputs come from useGst, the same as every other theme.
 */
export default function Gst3D() {
  const theme = useTheme();
  const motion = useMotion();
  const g = useGst();
  const { s, res, half } = g;
  const on = theme === "3d";
  const intra = s.supply === "intra";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const desk = useRef<HTMLElement>(null);
  const rates = useRef<HTMLElement>(null);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    el.style.setProperty("--y", rise(p, 0.1, 0.7).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
  }, on && motion);
  useQuiet([desk, rates], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  const lines: [string, string][] = [
    ["Amount before GST", inr2(res.base)],
    ...(intra ? [[`CGST @ ${half}`, inr2(res.cgst)], [`SGST @ ${half}`, inr2(res.sgst)]] as [string, string][] : [[`IGST @ ${fmtRate(s.rate)}`, inr2(res.igst)]] as [string, string][]),
    ["Total GST", inr2(res.tax)],
  ];

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the receipt prints ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="g4-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": 1, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.till}>
              <span className={styles.body}><i /></span>
              <div className={styles.paper}>
                <p className={styles.shop}>TAX INVOICE</p>
                {lines.map(([a, b], i) => (
                  <p key={a} className={styles.line} style={vars({ "--k": (i + 1) / (lines.length + 2) })}><span>{a}</span><b>{b}</b></p>
                ))}
                <p className={`${styles.line} ${styles.grand}`} style={vars({ "--k": (lines.length + 1) / (lines.length + 2) })}><span>TOTAL</span><b>{inr2(res.total)}</b></p>
                <p className={styles.thanks}>— thank you —</p>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> GST calculator</p>
              <h1 id="g4-title"><span>What the bill</span><span className={shell.fx}>is made of.</span></h1>
              <p className={shell.lede}>Add GST to a price, or pull the GST out of a price that already includes it. With the CGST and SGST split, or IGST between states.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Calculate GST</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to print</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{s.mode === "add" ? "Adding" : "Removing"} GST at {fmtRate(s.rate)}</p>
              <p className={shell.count}>{inr2(res.tax)}</p>
              <p className={shell.lede}>of tax {intra ? "split between the centre and your state" : "charged as IGST by the centre"}.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{s.mode === "add" ? "Total with GST" : "Price before GST"}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr2(s.mode === "add" ? res.total : res.base)}</p>
              <p className={shell.lede}>GST at {fmtRate(s.rate)} is <b>{inr2(res.tax)}</b> of it.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Enter a price <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="g4-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>The counter</p>
          <h2 id="g4-desk-h">Stack the tax on the price.</h2>
        </div>
        <div className={shell.split}>
          <Controls g={g} />
          <Result g={g} lines={lines} />
        </div>
      </section>

      <section ref={rates} className={shell.sec} aria-labelledby="g4-rate-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Every slab</p>
          <h2 id="g4-rate-h">{inr2(s.amt)} at every rate.</h2>
          <p className={shell.lede}>{s.mode === "add" ? "Treating the amount as the price before GST." : "Treating the amount as the price including GST."} Tap a column to use that rate.</p>
        </div>
        <Shelf g={g} />
      </section>

      <section className={shell.sec} aria-labelledby="g4-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="g4-notes-h">Read the invoice right.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>Figures are rounded to the paisa. Invoices may round GST to the nearest rupee. Some goods also carry a compensation cess on top of GST, which this doesn&apos;t include.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ g }: { g: G }) {
  const { s, set, slab, switchMode } = g;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={styles.modes} role="group" aria-label="Calculation">
        {([["add", "+ Add GST", "Price is before tax"], ["remove", "− Remove GST", "Price already includes tax"]] as [GstMode, string, string][]).map(([v, l, d]) => (
          <button key={v} type="button" aria-pressed={s.mode === v} onClick={() => switchMode(v)}><b>{l}</b><small>{d}</small></button>
        ))}
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="g4-amt">{s.mode === "add" ? "Amount before GST" : "Amount including GST"}</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="g4-amt" type="number" inputMode="decimal" min={0} step="any" value={s.amt} onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>
      <div className={shell.field}>
        <span className={shell.lab} id="g4-rate-l">GST rate</span>
        <div className={shell.chips} role="group" aria-labelledby="g4-rate-l">
          {GST_SLABS.map((x) => <button key={x.rate} type="button" aria-pressed={s.rate === x.rate} onClick={() => set({ rate: x.rate })}>{x.label}</button>)}
        </div>
        <div className={styles.custom}>
          <label htmlFor="g4-rate">Other rate</label>
          <span className={shell.unit}>
            <input id="g4-rate" type="number" inputMode="decimal" min={0} max={100} step="any" value={s.rate} onChange={(e) => set({ rate: clamp(+e.target.value || 0, 0, 100) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
        <p className={shell.under}>{slab ? slab.note : "Custom rate, for older invoices or cess."}</p>
      </div>
      <div className={shell.field}>
        <span className={shell.lab} id="g4-sup">Where is it sold?</span>
        <div className={shell.seg} role="group" aria-labelledby="g4-sup" data-right={s.supply === "inter" || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={s.supply === "intra"} onClick={() => set({ supply: "intra" })}>Within the state<small>CGST + SGST</small></button>
          <button type="button" aria-pressed={s.supply === "inter"} onClick={() => set({ supply: "inter" })}>To another state<small>IGST</small></button>
        </div>
      </div>
      <ResetButton onReset={g.reset} dirty={g.dirty} className={shell.reset} />
    </form>
  );
}

/** The price as a block, the GST as a slab on top that splits in two within a state. */
function Result({ g, lines }: { g: G; lines: [string, string][] }) {
  const { s, res, half } = g;
  const [copied, setCopied] = useState("");
  const intra = s.supply === "intra";
  const key = JSON.stringify(s);
  const copy = async () => {
    const text = [...lines.map(([a, b]) => `${a}: ${b}`), `Total amount: ${inr2(res.total)}`].join("\n");
    try { await navigator.clipboard.writeText(text); setCopied(key); } catch {}
  };
  const taxShare = res.total ? res.tax / res.total : 0;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>{s.mode === "add" ? "Total with GST" : "Price before GST"}</p>
        <p className={`${shell.big} ${shell.fx}`}>{inr2(s.mode === "add" ? res.total : res.base)}</p>
        <p className={shell.sub}>GST at {fmtRate(s.rate)}: <b>{inr2(res.tax)}</b></p>
      </div>
      <div className={styles.stackWrap} role="img" aria-label={`Price ${inr2(res.base)} with ${inr2(res.tax)} of GST on top`}>
        <div className={styles.stack} data-split={intra || undefined} style={vars({ "--g": clamp(taxShare, 0.04, 0.6) })}>
          <span className={styles.tax} data-half="a"><b>{intra ? `CGST ${half}` : `IGST ${fmtRate(s.rate)}`}</b></span>
          {intra && <span className={styles.tax} data-half="b"><b>SGST {half}</b></span>}
          <span className={styles.price}><b>Price</b></span>
        </div>
      </div>
      <dl className={styles.lines}>
        {lines.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
        <div className={styles.total}><dt>Total amount</dt><dd>{inr2(res.total)}</dd></div>
      </dl>
      <button type="button" className={shell.secondary} onClick={copy}>{copied === key ? "Copied ✓" : "Copy breakdown"}</button>
    </section>
  );
}

/** Every slab as a column: total height, with the GST part lit on top. */
function Shelf({ g }: { g: G }) {
  const { s, set } = g;
  const rows = GST_SLABS.map((x) => ({ x, r: calcGst({ ...s, rate: x.rate } as GstInputs) }));
  const top = Math.max(...rows.map((o) => o.r.total), 1);
  return (
    <>
      <div className={styles.shelf}>
        {rows.map(({ x, r }) => (
          <button key={x.rate} type="button" className={styles.col} aria-pressed={s.rate === x.rate} onClick={() => set({ rate: x.rate })}
            aria-label={`${x.label}: GST ${inr2(r.tax)}, total ${inr2(r.total)}`}
            style={vars({ "--h": r.total / top, "--g": r.total ? r.tax / r.total : 0 })}>
            <span className={styles.colBody}><i /></span>
            <b>{x.label}</b>
            <small>{inr2(r.tax)}</small>
          </button>
        ))}
      </div>
      <details className={shell.table}>
        <summary>See it as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Rate</th><th>Before GST</th><th>GST</th><th>Total</th><th>Used for</th></tr></thead>
            <tbody>
              {rows.map(({ x, r }) => <tr key={x.rate}><td>{x.label}</td><td>{inr2(r.base)}</td><td>{inr2(r.tax)}</td><td>{inr2(r.total)}</td><td>{x.note}</td></tr>)}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
