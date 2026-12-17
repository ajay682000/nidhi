"use client";

import { useRef } from "react";
import { GROUPED, fmtPct, useTds } from "@/components/tds/useTds";
import { fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import ResetButton from "@/components/theme/ResetButton";
import { CONTRACT_YEAR_LIMIT, KINDS } from "@/lib/tds";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./tds3d.module.css";

const NOTES = [
  { t: "New law, same rates", d: "From 1 April 2026 the Income-tax Act, 2025 lists all TDS in one section (393). Rates and limits carry over; the familiar section numbers are shown." },
  { t: "Not an extra tax", d: "TDS is advance tax. It shows in your Form 26AS and AIS, and counts against your tax when you file, or comes back as a refund." },
  { t: "When it's paid", d: "The payer deposits it by the 7th of the next month (30 April for March), files a quarterly return and gives you Form 16A." },
  { t: "Form 15G / 15H", d: "Stops TDS on interest and dividends when your total income is under the taxable limit. 15H is for those 60 and older." },
  { t: "Give your PAN", d: "Without it, TDS jumps to at least 20%, and the credit may not reach you." },
];

type T = ReturnType<typeof useTds>;

/**
 * TDS for the 3D theme: its own UI. A block of money floats in space and, as you scroll, the TDS
 * slice breaks off and slides away to the government, leaving what reaches the payee. Then every
 * kind of payment stands on a tilted rate board you can pick from. Maths and saved inputs come from useTds.
 */
export default function Tds3D() {
  const theme = useTheme();
  const motion = useMotion();
  const t = useTds();
  const { res, kind } = t;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const desk = useRef<HTMLElement>(null);
  const board = useRef<HTMLElement>(null);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    el.style.setProperty("--y", rise(p, 0.1, 0.8).toFixed(4));
    el.style.setProperty("--k", rise(p, 0.3, 0.62).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.66, 0.8).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.72, 0.8)), rise(p, 0.8, 0.9)]);
  }, on && motion);
  useQuiet([desk, board], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  // the slice is drawn at least 6% wide so a 1% or 2% TDS is still visible
  const share = res.gross > 0 ? res.tds / res.gross : 0;
  const cut = res.tds > 0 ? Math.min(0.5, Math.max(0.06, share)) : 0;

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the block splits ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="td3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={vars({ "--cut": cut.toFixed(4), ...(motion ? {} : { "--y": 1, "--k": 1, "--done": 1 }) })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.space}>
              <span className={styles.slab} data-k="net"><i data-f="front"><b>{short(res.net)}</b></i><i data-f="top" /><i data-f="side" /></span>
              {cut > 0 && <span className={styles.slab} data-k="tds"><i data-f="front"><b>{short(res.tds)}</b></i><i data-f="top" /><i data-f="side" /></span>}
              <span className={styles.stamp}>{res.applies ? `TDS @ ${fmtPct(res.rate)}` : "No TDS"}</span>
            </div>
            <p className={styles.tag}><span><i data-k="net" /> To the payee</span><span><i data-k="tds" /> To the government</span></p>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> TDS calculator</p>
              <h1 id="td3-title"><span>A slice off the top,</span><span className={shell.fx}>before it reaches you.</span></h1>
              <p className={shell.lede}>Interest, rent, fees, commission, winnings and property: see how much tax is deducted at source, and what is paid out.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Work out my TDS</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to cut the slice</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{kind.label} · {kind.sec}</p>
              <p className={shell.count}>{inr(res.gross)}</p>
              <p className={shell.lede}>{res.applies ? `${fmtPct(res.rate)} is held back and sent to the government in the payee's name.` : "Under the limit, so nothing is held back."}</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>TDS deducted</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.tds)}</p>
              <p className={shell.lede}>{inr(res.net)} is paid out. {res.reason}</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the payment <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="td3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your payment</p>
          <h2 id="td3-desk-h">What&apos;s held back.</h2>
        </div>
        <div className={shell.split}>
          <Controls t={t} />
          <Result t={t} />
        </div>
      </section>

      <section ref={board} className={shell.sec} aria-labelledby="td3-board-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Rates for FY 2026-27</p>
          <h2 id="td3-board-h">The rate board.</h2>
          <p className={shell.lede}>Every common payment, its rate and the limit before TDS starts. Pick one to work it out.</p>
        </div>
        <Board t={t} after={toDesk} />
      </section>

      <section className={shell.sec} aria-labelledby="td3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="td3-notes-h">Get the credit you&apos;re due.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>For resident payees. Salary TDS follows your slab rate: use the income tax calculator.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ t }: { t: T }) {
  const { s, set, kind, pick, lab } = t;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <span className={shell.lab} id="td3-payee">Paid to</span>
        <div className={shell.seg} role="group" aria-labelledby="td3-payee" data-right={s.payee === "other" || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={s.payee === "ind"} onClick={() => set({ payee: "ind" })}>A person<small>individual or HUF</small></button>
          <button type="button" aria-pressed={s.payee === "other"} onClick={() => set({ payee: "other" })}>A business<small>firm or company</small></button>
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="td3-kind">Payment for</label>
        <select id="td3-kind" className={`${shell.date} ${styles.select}`} value={s.kind} onChange={(e) => pick(e.target.value)}>
          {GROUPED.map((g) => (
            <optgroup key={g.id} label={g.label}>
              {g.kinds.map((k) => <option key={k.id} value={k.id}>{k.label} ({k.sec})</option>)}
            </optgroup>
          ))}
        </select>
        <p className={shell.under}>{kind.note}</p>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="td3-amt">{lab.label} <span className={shell.hint}>{lab.hint}</span></label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="td3-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amount}
            onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>

      {kind.basis === "month" && (
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="td3-m">Months of rent <span className={shell.hint}>this financial year</span></label>
          <span className={shell.unit}>
            <input id="td3-m" type="number" inputMode="numeric" min={1} max={12} value={s.months}
              onChange={(e) => set({ months: Math.max(1, Math.min(12, Math.round(+e.target.value || 1))) })} />
            <span aria-hidden>months</span>
          </span>
        </div>
      )}
      {(kind.basis === "contract" || kind.basis === "property") && (
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="td3-tot">
            {kind.basis === "contract" ? "Total paid to them this year" : "Stamp duty value"} <span className={shell.hint}>{kind.basis === "contract" ? `over ${short(CONTRACT_YEAR_LIMIT)}: every bill has TDS` : "if higher than the price"}</span>
          </label>
          <div className={shell.money}>
            <span aria-hidden>₹</span>
            <input id="td3-tot" type="number" inputMode="numeric" min={0} step={1000} value={s.total || ""} placeholder={kind.basis === "contract" ? String(s.amount) : "Optional"}
              onChange={(e) => set({ total: Math.max(0, +e.target.value || 0) })} />
          </div>
        </div>
      )}

      <label className={shell.switch}>
        <input type="checkbox" checked={s.pan} onChange={(e) => set({ pan: e.target.checked })} />
        <i aria-hidden /> PAN given
      </label>
      {kind.id === "fd" && (
        <label className={shell.switch}>
          <input type="checkbox" checked={s.senior} onChange={(e) => set({ senior: e.target.checked })} />
          <i aria-hidden /> Senior citizen (60+)
        </label>
      )}
      {kind.form15 && (
        <label className={shell.switch}>
          <input type="checkbox" checked={s.form15} onChange={(e) => set({ form15: e.target.checked })} />
          <i aria-hidden /> Form 15G / 15H given
        </label>
      )}
      <ResetButton onReset={t.reset} dirty={t.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ t }: { t: T }) {
  const { s, res, kind } = t;
  if (!res.valid) return <section className={`${shell.panel} ${shell.sticky}`}><p className={shell.sub}>Enter the amount to see the TDS.</p></section>;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>TDS under {kind.sec}</p>
        <p className={`${shell.big} ${shell.fx}`}>{inr(res.tds)}</p>
        <p className={shell.sub}>{res.applies ? `${fmtPct(res.rate)} of ${inr(res.base)}. ` : ""}{res.reason}</p>
      </div>
      <div className={styles.split} role="img" aria-label={`${inr(res.net)} paid out, ${inr(res.tds)} deducted`}>
        <i data-k="net" style={{ flexGrow: Math.max(1, Math.round(res.net)) }} />
        {res.tds > 0 && <i data-k="tds" style={{ flexGrow: Math.round(res.tds) }} />}
      </div>
      <dl className={shell.stats}>
        <div><dt>{kind.basis === "month" ? `Rent, ${s.months} month${s.months === 1 ? "" : "s"}` : kind.basis === "property" ? "Price" : "Amount due"}</dt><dd>{inr(res.gross)}</dd></div>
        <div><dt>Paid out</dt><dd data-pos>{inr(res.net)}</dd></div>
        <div><dt>Rate</dt><dd>{fmtPct(res.applies ? res.rate : res.baseRate)}</dd></div>
        <div><dt>Limit</dt><dd>{inr(res.limit)}{kind.basis === "month" ? " /mo" : ""}</dd></div>
        {kind.basis === "month" && res.applies && <div data-wide><dt>Each month</dt><dd>{inr(res.perMonth)}</dd></div>}
      </dl>
    </section>
  );
}

/** Every kind of payment as a tile on a tilted board. Picking one takes you back to the desk. */
function Board({ t, after }: { t: T; after: () => void }) {
  const { s, pick } = t;
  return (
    <div className={styles.boardWrap}>
      <div className={styles.board} role="group" aria-label="Payment types">
        {KINDS.map((k) => {
          const r = k.rate[s.payee];
          return (
            <button key={k.id} type="button" className={styles.tile} aria-pressed={s.kind === k.id} data-g={k.group}
              style={vars({ "--r": Math.min(1, r / 30).toFixed(3) })} onClick={() => { pick(k.id); after(); }}>
              <small>{k.sec}</small>
              <b>{fmtPct(r)}</b>
              <span>{k.label}</span>
              <em>{k.basis === "month" ? `over ${short(k.limit)}/mo` : k.basis === "property" ? `${short(k.limit)}+` : `over ${short(k.limit)}`}</em>
            </button>
          );
        })}
      </div>
    </div>
  );
}
