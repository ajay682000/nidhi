"use client";

import { useRef, useState } from "react";
import { PRESETS, addMonths, useMis } from "@/components/mis/useMis";
import { clamp, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { fmtMonth, monthIso } from "@/lib/emi";
import { MIS_LIMIT, MIS_MIN, MIS_MONTHS, MIS_RATE, SLABS, type MisHolder } from "@/lib/mis";
import shell from "@/components/three/shell3d.module.css";
import styles from "./mis3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "Interest is 7.4%", d: "A year, for October–December 2026, fixed for the whole 5 years once you open the account." },
  { t: "Limits", d: "₹1,000 minimum, then multiples of ₹1,000. Up to ₹9 lakh in a single account and ₹15 lakh in a joint account of up to 3 adults, with each holder owning an equal share." },
  { t: "Payouts don't compound", d: "If you don't need the income, a Post Office time deposit or an RD will grow your money faster." },
  { t: "Tax", d: "Interest is taxed at your slab, with no 80C benefit. The post office doesn't deduct TDS, so declare it in your return." },
  { t: "After 5 years", d: "The deposit comes back. If the holder dies earlier, the account closes and the money goes to the nominee or legal heirs." },
];
const FLYERS = 3;

type Mis = ReturnType<typeof useMis>;

/**
 * Post Office MIS calculator for the 3D theme: its own UI. A red pillar box posts you a
 * letter every month as you scroll, and the pile grows; at the end your deposit comes back.
 * At the counter you pick the account with a rubber stamp and open the envelope to read
 * your payout; the sorting rack holds all 60 payouts, and pulling its lever (or tapping a
 * slot) shows what closing early costs.
 * The maths and saved inputs come from useMis, the same as every other theme.
 */
export default function Mis3D() {
  const theme = useTheme();
  const motion = useMotion();
  const mis = useMis();
  const { s, res, loaded, maturity } = mis;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const flyers = useRef<(HTMLSpanElement | null)[]>([]);
  const nEl = useRef<HTMLSpanElement>(null);
  const totEl = useRef<HTMLSpanElement>(null);
  const meter = useRef<HTMLElement>(null);
  const counter = useRef<HTMLElement>(null);
  const rack = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const m = rise(p, 0.14, 0.72) * MIS_MONTHS;
    el.style.setProperty("--m", m.toFixed(3));
    el.style.setProperty("--pile", (m / MIS_MONTHS).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.74, 0.88).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.72, 0.8)), rise(p, 0.82, 0.92)]);
    // a few letters in the air at once, each a little behind the last
    flyers.current.forEach((f, j) => {
      if (!f) return;
      const q = m - j * (1 / FLYERS);
      const t = q > 0 && m < MIS_MONTHS ? q - Math.floor(q) : 0;
      f.style.setProperty("--q", t.toFixed(4));
    });
    const k = Math.floor(m);
    if (k !== shown.current) {
      shown.current = k;
      if (nEl.current) nEl.current.textContent = String(k);
      if (totEl.current) totEl.current.textContent = inr(res.monthly * k);
      if (meter.current) meter.current.style.transform = `scaleX(${(k / MIS_MONTHS).toFixed(4)})`;
    }
  }, on && motion);
  useQuiet([counter, rack], on);

  const toCounter = () => counter.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the pillar box posts you a letter a month ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="m3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--m": MIS_MONTHS, "--pile": 1, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <PillarBox />
            {Array.from({ length: FLYERS }, (_, j) => (
              <span key={j} ref={(el) => { flyers.current[j] = el; }} className={styles.flyer}><i /></span>
            ))}
            <div className={styles.pile}>
              {Array.from({ length: 24 }, (_, k) => <span key={k} className={styles.sheet} style={vars({ "--k": k })} />)}
            </div>
            <div className={styles.parcel}><b>{short(res.deposit)}</b><small>back to you</small></div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Post Office MIS · {s.rate}% · 5 years</p>
              <h1 id="m3-title"><span>Post it once.</span><span className={shell.fx}>Get a letter every month.</span></h1>
              <p className={shell.lede}>Put in a lump sum once and get interest in your savings account every month for 5 years, then your money back.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toCounter}>Open an account</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to start the post</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{inr(res.monthly)} every month</p>
              <p className={shell.count}>Payout <span ref={nEl}>0</span> <small className={styles.of}>of 60</small></p>
              <p className={shell.lede}>So far you&apos;ve received <b ref={totEl}>₹0</b>.</p>
              <div className={shell.meter}><i ref={meter} /></div>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{loaded ? `On ${fmtMonth(maturity)}` : "After 5 years"}, your deposit comes back</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.endWealth)}</p>
              <p className={shell.lede}>{inr(res.deposit)} back, plus {s.reinvest ? `${inr(res.rdMaturity)} from the RD` : `${inr(res.total)} in 60 payouts`}, before tax.</p>
              <button type="button" className={shell.secondary} onClick={toCounter}>Change the deposit <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- the counter ---------- */}
      <section ref={counter} className={shell.sec} aria-labelledby="m3-counter-h">
        <div className={shell.head}>
          <p className={shell.kicker}>At the counter</p>
          <h2 id="m3-counter-h">Stamp it. Seal it.</h2>
        </div>
        <div className={shell.split}>
          <Controls mis={mis} />
          <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
            <Envelope mis={mis} />
            <dl className={shell.stats}>
              <div><dt>Deposit</dt><dd>{inr(res.deposit)}</dd></div>
              <div><dt>Interest over 5 years</dt><dd>{inr(res.total)}</dd></div>
              {s.slab > 0 && <div data-wide><dt>Tax on it, at {s.slab}% + cess</dt><dd data-neg>−{inr(res.taxTotal)}</dd></div>}
              <div><dt>First payout</dt><dd>{loaded ? fmtMonth(mis.first) : "—"}</dd></div>
              <div><dt>Deposit back on</dt><dd>{loaded ? fmtMonth(maturity) : "—"}</dd></div>
            </dl>
            {s.reinvest && (
              <p className={shell.notice}>
                <b>RD at maturity: {inr(res.rdMaturity)}.</b> {inr(res.monthly)} a month for 60 months at {s.rdRate}% earns {inr(res.rdInterest)} more than taking the payouts.
              </p>
            )}
            <div className={styles.total}>
              <span>After 5 years you&apos;ll have received</span>
              <b>{inr(res.endWealth)}</b>
              <small>{inr(res.deposit)} back + {s.reinvest ? `${inr(res.rdMaturity)} from the RD` : `${inr(res.total)} in payouts`}, before tax</small>
            </div>
          </section>
        </div>
      </section>

      <Rack mis={mis} sectionRef={rack} />

      <section className={shell.sec} aria-labelledby="m3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="m3-notes-h">The small print.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate. Check the current rate and rules at your post office before you invest.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function PillarBox() {
  return (
    <div className={styles.box}>
      <span className={styles.shadow} />
      <div className={styles.drum}>
        {Array.from({ length: 16 }, (_, i) => <span key={i} style={vars({ "--i": i })} />)}
      </div>
      <span className={styles.dome} />
      <span className={styles.band} />
      <span className={styles.slot} />
      <span className={styles.plate}>POST</span>
      <span className={styles.door}><i>Collections<br />daily</i></span>
    </div>
  );
}

function Controls({ mis }: { mis: Mis }) {
  const { s, set, res, loaded, thisMonth } = mis;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <span className={shell.lab} id="m3-acct">Account</span>
        <div className={styles.stamps} role="radiogroup" aria-labelledby="m3-acct">
          {(["single", "joint"] as MisHolder[]).map((h) => (
            <button key={h} type="button" role="radio" aria-checked={s.holder === h} onClick={() => set({ holder: h })}>
              <span className={styles.handle} aria-hidden />
              <span className={styles.stampFace}>
                <b>{h === "single" ? "Single" : "Joint"}</b>
                <small>{h === "single" ? "1 holder" : "up to 3"} · up to {short(MIS_LIMIT[h])}</small>
              </span>
              <span className={styles.ink} aria-hidden>{h === "single" ? "SINGLE" : "JOINT"}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="m3-amt">Deposit</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="m3-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amount}
            onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
        </div>
        <div className={shell.chips}>
          {PRESETS.filter((v) => v <= res.limit).map((v) => <button key={v} type="button" aria-pressed={s.amount === v} onClick={() => set({ amount: v })}>{short(v)}</button>)}
        </div>
        {res.capped && <p className={shell.warn}>A {s.holder} account takes up to {inr(res.limit)}, so that&apos;s what&apos;s counted.</p>}
        {res.belowMin && <p className={shell.warn}>The minimum deposit is {inr(MIS_MIN)}.</p>}
      </div>

      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="m3-rate">Interest</label>
          <span className={shell.unit}>
            <input id="m3-rate" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rate}
              onChange={(e) => set({ rate: Math.max(0, Math.min(15, +e.target.value || 0)) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="m3-start">Opening month</label>
          <input id="m3-start" className={shell.date} type="month" value={s.start || (loaded ? monthIso(thisMonth) : "")} onChange={(e) => set({ start: e.target.value })} />
        </div>
      </div>
      {s.rate !== MIS_RATE && <button type="button" className={styles.reset} onClick={() => set({ rate: MIS_RATE })}>Use the current rate ({MIS_RATE}%)</button>}

      <div className={shell.field}>
        <span className={shell.lab} id="m3-slab">Your income tax slab</span>
        <div className={shell.chips} role="radiogroup" aria-labelledby="m3-slab">
          {SLABS.map((x) => <button key={x} type="button" role="radio" className={shell.key} aria-checked={s.slab === x} onClick={() => set({ slab: x })}>{x === 0 ? "No tax" : `${x}%`}</button>)}
        </div>
      </div>

      <label className={shell.switch}>
        <input type="checkbox" role="switch" checked={s.reinvest} onChange={(e) => set({ reinvest: e.target.checked })} />
        <i aria-hidden />
        <span>Put each payout into a Post Office RD <span className={shell.hint}>a popular way to grow the income</span></span>
      </label>
      {s.reinvest && (
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="m3-rd">RD interest</label>
          <span className={shell.unit} style={{ maxWidth: 160 }}>
            <input id="m3-rd" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rdRate}
              onChange={(e) => set({ rdRate: Math.max(0, Math.min(15, +e.target.value || 0)) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
      )}
      <ResetButton onReset={mis.reset} dirty={mis.dirty} className={shell.reset} />
    </form>
  );
}

/** The payout as a letter: the envelope opens and the letter slides up. */
function Envelope({ mis }: { mis: Mis }) {
  const { s, res } = mis;
  const [open, setOpen] = useState(true);
  return (
    <div className={styles.envWrap}>
      <button type="button" className={styles.env} data-open={open || undefined} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className={styles.back} aria-hidden />
        <span className={styles.letter}>
          <span className={shell.k}>Every month you get</span>
          <span className={styles.amount}>{inr(res.monthly)}</span>
          <span className={styles.letterSub}>
            {s.slab > 0 ? <>About <b>{inr(res.monthlyAfterTax)}</b> after {s.slab}% tax · </> : null}{inr(res.yearly)} a year
          </span>
        </span>
        <span className={styles.front} aria-hidden />
        <span className={styles.flap} aria-hidden />
        <span className={styles.seal} aria-hidden>₹</span>
        <span className={shell.sr}>{open ? "Close the envelope" : "Open the envelope"}</span>
      </button>
      <p className={styles.envHint} aria-hidden>{open ? "Tap the envelope to seal it" : `Tap to open: ${inr(res.monthly)} a month`}</p>
      <p className={shell.sr} aria-live="polite">Every month you get {inr(res.monthly)}.</p>
    </div>
  );
}

/** The sorting rack: a pigeonhole for each of the 60 payouts, and a lever to close early. */
function Rack({ mis, sectionRef }: { mis: Mis; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { set, res, loaded, start } = mis;
  const e = res.early;
  const pick = (k: number) => set({ closeAfter: clamp(k, 12, 59) });

  return (
    <section ref={sectionRef} className={shell.sec} aria-labelledby="m3-rack-h">
      <div className={shell.head}>
        <p className={shell.kicker}>60 payouts</p>
        <h2 id="m3-rack-h">The sorting rack.</h2>
        <p>{inr(res.monthly)} lands in your post office savings account each month. Pull the lever, or tap a slot, to see what closing early would leave you with.</p>
      </div>

      <div className={styles.rackWrap}>
        <div className={styles.rack} role="group" aria-label="Close the account after this payout">
          {Array.from({ length: 5 }, (_, y) => (
            <div key={y} className={styles.shelf}>
              <b className={styles.yr}>Year {y + 1}</b>
              {Array.from({ length: 12 }, (_, m) => {
                const k = y * 12 + m + 1;
                const state = k <= e.months ? "got" : "left";
                return (
                  <button key={m} type="button" className={styles.hole} data-state={state} data-lock={k < 12 || undefined}
                    aria-label={`Close after payout ${k}${loaded ? `, ${fmtMonth(addMonths(start, k))}` : ""}`}
                    aria-pressed={k === e.months} disabled={k < 12 || k > 59} onClick={() => pick(k)}>
                    <i aria-hidden />
                    <span>{loaded ? addMonths(start, k).toLocaleDateString("en-IN", { month: "short" }) : k}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className={styles.leverBox}>
          <label className={shell.lab} htmlFor="m3-close">Close after <b>{e.months} months</b> <span className={shell.hint}>({(e.months / 12).toFixed(1)} years)</span></label>
          <input id="m3-close" type="range" className={styles.lever} min={12} max={59} step={1} value={e.months}
            style={vars({ "--t": (e.months - 12) / 47 })} onChange={(ev) => set({ closeAfter: +ev.target.value })} />
          <div className={styles.marks} aria-hidden><span>1 year</span><span>3 years</span><span>5 years</span></div>

          <div className={styles.ticket} aria-live="polite">
            <dl>
              <div><dt>Payouts received</dt><dd>{inr(e.interest)}</dd></div>
              <div><dt>Penalty, {e.penaltyPct}% of deposit</dt><dd data-neg>−{inr(e.penalty)}</dd></div>
              <div><dt>Deposit returned</dt><dd>{inr(e.back)}</dd></div>
              <div data-net><dt>Net earned</dt><dd>{inr(e.net)}</dd></div>
            </dl>
            <p>No closing in the first year. 2% is deducted before 3 years and 1% after that.</p>
          </div>
        </div>
      </div>
      <p className={shell.small}>Running total after 5 years: {inr(res.total)}. Lit slots are the payouts you&apos;d get if you closed after {e.months} months.</p>
    </section>
  );
}
