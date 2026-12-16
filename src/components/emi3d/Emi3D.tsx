"use client";

import { useMemo, useRef, useState } from "react";
import { monthsText, plural, useEmi, useNoCost } from "@/components/emi/useEmi";
import { clamp, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { LOAN_PRESETS, NOCOST_TENURES, fmtMonth, monthIso, type TenureUnit } from "@/lib/emi";
import shell from "@/components/three/shell3d.module.css";
import styles from "./emi3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "The formula", d: "EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1), where r is the yearly rate ÷ 12 and n is the number of months." },
  { t: "Interest comes first", d: "Each EMI pays the month's interest on what you still owe, and the rest goes to principal. That's why early EMIs are mostly interest." },
  { t: "Prepay early", d: "Extra payments in the first few years save far more interest than the same amount near the end." },
  { t: "Floating-rate loans", d: "No prepayment charges on floating-rate loans taken by individuals. When the rate changes, banks usually change the tenure, not the EMI." },
  { t: "Tax (old regime)", d: "Home loan interest up to ₹2 lakh a year is deductible under Section 24(b), and principal under 80C. Education loan interest under 80E." },
  { t: "Loan type buttons", d: "They fill in example figures only. Use the rate your lender actually offers you." },
];

type E = ReturnType<typeof useEmi>;

/**
 * EMI calculator for the 3D theme: its own UI. Scroll and the loan tower comes down a year at
 * a time while the interest you pay piles up beside it as sand. A 3D pie splits the total,
 * two tracks race to show what prepaying saves, the years stand as bars you tap, and a
 * No Cost EMI price tag flips over to show what it really costs.
 * The maths and saved inputs come from useEmi, the same as every other theme.
 */
export default function Emi3D() {
  const theme = useTheme();
  const motion = useMotion();
  const emi = useEmi();
  const { s, view, loaded } = emi;
  const { res } = view;
  const on = theme === "3d";
  const n = Math.max(1, res.years.length);
  const P = Math.max(1, s.amt);

  // cumulative interest at the end of each year, as a share of the principal
  const cumInt = useMemo(() => {
    const out: number[] = [];
    let c = 0;
    for (const y of res.years) { c += y.interest; out.push(c / P); }
    return out;
  }, [res, P]);

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const balEl = useRef<HTMLElement>(null);
  const intEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const prepay = useRef<HTMLElement>(null);
  const yearsRef = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el || !cumInt.length) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.12, 0.68) * n;
    const k = Math.min(n - 1, Math.floor(y)), f = y - Math.floor(y);
    const prev = k > 0 ? cumInt[k - 1] : 0;
    el.style.setProperty("--y", y.toFixed(3));
    el.style.setProperty("--ip", (y >= n ? cumInt[n - 1] : prev + (cumInt[k] - prev) * f).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const at = clamp(Math.floor(y), 0, n - 1);
    if (at !== shown.current) {
      shown.current = at;
      const yr = res.years[at];
      if (yrEl.current) yrEl.current.textContent = String(yr.year);
      if (balEl.current) balEl.current.textContent = inr(at === 0 && y < 0.5 ? s.amt : res.years[Math.max(0, at - 1)].bal);
      if (intEl.current) intEl.current.textContent = inr(cumInt[Math.max(0, at - 1)] * P * (at === 0 ? 0 : 1));
    }
  }, on && motion && cumInt.length > 0);
  useQuiet([desk, prepay, yearsRef], on);

  const sandMax = Math.max(1, cumInt[cumInt.length - 1] || 0);
  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the loan tower comes down ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="e3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`}
          style={vars({ "--n": n, "--smax": sandMax, ...(motion ? {} : { "--y": n, "--ip": cumInt[n - 1] || 0, "--done": 1 }) })}>
          <div className={styles.siteWrap} aria-hidden>
            <div className={styles.site}>
              <div className={styles.tower}>
                {res.years.map((yr, k) => (
                  <span key={yr.year} className={styles.block} style={vars({ "--k": k, "--h": yr.principal / P })}>
                    {yr.principal / P > 0.035 && <b>{yr.year}</b>}
                  </span>
                ))}
              </div>
              <div className={styles.heap}><span /><b>Interest paid</b></div>
              <span className={styles.ground} />
            </div>
            <div className={styles.free}>Debt-free{loaded ? ` · ${fmtMonth(res.end)}` : ""}</div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Loan EMI</p>
              <h1 id="e3-title"><span>Bring it down,</span><span className={shell.fx}>block by block.</span></h1>
              <p className={shell.lede}>Every EMI knocks a piece off your loan, and pays the bank&apos;s interest on the rest. Here&apos;s your loan as a tower, and the interest as the sand it leaves behind.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Work out my EMI</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to start paying</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{inr(res.emi)} a month at {s.rate}%</p>
              <p className={shell.count}><span ref={yrEl}>{res.years[0]?.year}</span></p>
              <p className={shell.lede}>Still owed: <b ref={balEl}>{inr(s.amt)}</b>. Interest paid so far: <b ref={intEl} className={styles.sandInk}>₹0</b>. The first blocks are thin: early EMIs are mostly interest.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>Your EMI</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.emi)}</p>
              <p className={shell.lede}>For {monthsText(res.months.length)}. You pay back {inr(res.total)}, of which <b className={styles.sandInk}>{inr(res.interest)}</b> is interest.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the loan <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="e3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your loan</p>
          <h2 id="e3-desk-h">Shape the loan.</h2>
        </div>
        <div className={shell.split}>
          <Controls emi={emi} />
          <Result emi={emi} />
        </div>
      </section>

      <Prepay emi={emi} sectionRef={prepay} />
      <Years emi={emi} sectionRef={yearsRef} />
      <NoCost />

      <section className={shell.sec} aria-labelledby="e3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="e3-notes-h">Before you sign.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate. Lenders may charge broken-period interest before the first EMI, round the EMI, or add fees and insurance, so actual figures can differ slightly.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ emi }: { emi: E }) {
  const { s, set, loaded, thisMonth } = emi;
  const maxTenure = s.unit === "y" ? 30 : 360;
  const active = LOAN_PRESETS.find((p) => p.amt === s.amt && p.rate === s.rate && p.tenure === s.tenure && s.unit === "y");
  const setTenure = (v: number) => { const t = Math.round(v); if (t >= 1 && t <= maxTenure) set({ tenure: t }); };
  const switchUnit = (unit: TenureUnit) => {
    if (unit !== s.unit) set({ unit, tenure: unit === "m" ? s.tenure * 12 : Math.max(1, Math.round(s.tenure / 12)) });
  };
  const amt = clamp(s.amt, 50000, 20000000);
  const rate = clamp(s.rate, 5, 24);

  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <span className={shell.lab} id="e3-type">Start from</span>
        <div className={shell.chips} role="group" aria-labelledby="e3-type">
          {LOAN_PRESETS.map((p) => (
            <button key={p.label} type="button" className={shell.key} aria-pressed={active?.label === p.label}
              onClick={() => set({ amt: p.amt, rate: p.rate, tenure: p.tenure, unit: "y" })}>{p.label}</button>
          ))}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="e3-amt">Loan amount</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="e3-amt" type="number" inputMode="numeric" min={0} step={10000} value={s.amt} onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
        </div>
        <input type="range" className={shell.range} min={50000} max={20000000} step={50000} aria-label="Loan amount slider" value={amt}
          style={vars({ "--t": (amt - 50000) / (20000000 - 50000) })} onChange={(e) => set({ amt: +e.target.value })} />
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="e3-rate">Interest rate <span className={shell.hint}>a year</span></label>
        <div className={styles.rangeRow}>
          <input type="range" className={shell.range} min={5} max={24} step={0.05} aria-label="Interest rate slider" value={rate}
            style={vars({ "--t": (rate - 5) / 19 })} onChange={(e) => set({ rate: +e.target.value })} />
          <span className={shell.unit}>
            <input id="e3-rate" type="number" inputMode="decimal" min={0} max={36} step={0.05} value={s.rate}
              onChange={(e) => { const v = +e.target.value; if (v >= 0 && v <= 36) set({ rate: v }); }} />
            <span aria-hidden>%</span>
          </span>
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="e3-ten">Tenure</label>
        <div className={styles.rangeRow}>
          <input type="range" className={shell.range} min={1} max={maxTenure} step={1} aria-label="Tenure slider" value={Math.min(maxTenure, s.tenure)}
            style={vars({ "--t": (Math.min(maxTenure, s.tenure) - 1) / (maxTenure - 1) })} onChange={(e) => setTenure(+e.target.value)} />
          <span className={shell.unit}>
            <input id="e3-ten" type="number" inputMode="numeric" min={1} max={maxTenure} value={s.tenure} onChange={(e) => setTenure(+e.target.value)} />
          </span>
        </div>
        <div className={shell.seg} role="group" aria-label="Tenure unit" data-right={s.unit === "m" || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={s.unit === "y"} onClick={() => switchUnit("y")}>Years</button>
          <button type="button" aria-pressed={s.unit === "m"} onClick={() => switchUnit("m")}>Months</button>
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="e3-start">First EMI</label>
        <input id="e3-start" className={shell.date} type="month" value={s.start || (loaded ? monthIso(thisMonth) : "")} onChange={(e) => set({ start: e.target.value })} />
      </div>
      <ResetButton onReset={emi.reset} dirty={emi.dirty} className={shell.reset} />
    </form>
  );
}

/** The EMI and a 3D pie of principal against interest. */
function Result({ emi }: { emi: E }) {
  const { s, view, loaded } = emi;
  const { res } = view;
  const pShare = res.total ? s.amt / res.total : 1;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result" aria-live="polite">
      <p className={shell.k}>Monthly EMI</p>
      <p className={`${shell.big} ${shell.fx}`}>{inr(res.emi)}</p>
      <p className={shell.sub}>{s.extra > 0 ? <>+ {inr(s.extra)} extra = <b>{inr(res.emi + s.extra)}</b> a month</> : <>for {plural(res.n, "month")}</>}</p>

      <div className={styles.pieRow}>
        <div className={styles.pie} aria-hidden style={vars({ "--p": pShare })}>
          {Array.from({ length: 10 }, (_, k) => <i key={k} style={vars({ "--k": k })} />)}
        </div>
        <ul className={styles.pieKey}>
          <li data-c="p"><span>Principal</span><b>{inr(s.amt)}</b><small>{(pShare * 100).toFixed(0)}%</small></li>
          <li data-c="i"><span>Interest</span><b>{inr(res.interest)}</b><small>{(100 - pShare * 100).toFixed(0)}%</small></li>
        </ul>
      </div>
      <dl className={shell.stats}>
        <div><dt>Total you pay</dt><dd>{inr(res.total)}</dd></div>
        <div><dt>Last EMI</dt><dd>{loaded ? fmtMonth(res.end) : "–"}</dd></div>
      </dl>
    </section>
  );
}

/** Two tracks: the loan as it is, and with an extra payment each month. */
function Prepay({ emi, sectionRef }: { emi: E; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { s, set, view, loaded } = emi;
  const { res, base } = view;
  const max = Math.max(50000, Math.ceil(res.emi / 1000) * 1000);
  const longest = base.months.length || 1;
  const extra = clamp(s.extra, 0, max);
  return (
    <section ref={sectionRef} className={shell.sec} aria-labelledby="e3-pre-h">
      <div className={shell.head}>
        <p className={shell.kicker}>The shortcut</p>
        <h2 id="e3-pre-h">Pay a little extra.</h2>
        <p>Anything you pay over the EMI goes straight to the principal. Slide the extra and watch the second track get shorter.</p>
      </div>
      <div className={`${shell.panel} ${styles.prePanel}`}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="e3-extra">Extra each month</label>
          <div className={styles.rangeRow}>
            <input type="range" className={shell.range} min={0} max={max} step={500} aria-label="Extra payment slider" value={extra}
              style={vars({ "--t": extra / max })} onChange={(e) => set({ extra: +e.target.value })} />
            <span className={shell.money}>
              <span aria-hidden>₹</span>
              <input id="e3-extra" type="number" inputMode="numeric" min={0} step={1000} value={s.extra} onChange={(e) => set({ extra: Math.max(0, +e.target.value || 0) })} />
            </span>
          </div>
        </div>

        <div className={styles.tracks} aria-hidden>
          <div className={styles.lane}>
            <span className={styles.laneLab}>As it is · {monthsText(base.months.length)}</span>
            <span className={styles.road} style={vars({ "--l": 1 })}><i /></span>
          </div>
          <div className={styles.lane} data-fast>
            <span className={styles.laneLab}>{s.extra > 0 ? `With ${short(s.extra)} extra · ${monthsText(res.months.length)}` : "Add an extra payment to race"}</span>
            <span className={styles.road} style={vars({ "--l": res.months.length / longest })}><i /></span>
          </div>
        </div>

        <p className={styles.saved} aria-live="polite">
          {s.extra > 0 && res.emi > 0
            ? <>You save <b>{inr(view.saved)}</b> in interest and finish <b>{monthsText(view.cut)}</b> early{loaded ? <> ({fmtMonth(res.end)} instead of {fmtMonth(base.end)})</> : null}.</>
            : <>No extra yet. Try {short(Math.round(res.emi * 0.1 / 500) * 500 || 1000)} a month to see what it saves.</>}
        </p>
      </div>
    </section>
  );
}

/** What you pay each calendar year, principal and interest stacked. Tap a year to read it. */
function Years({ emi, sectionRef }: { emi: E; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { view } = emi;
  const { res } = view;
  const [sel, setSel] = useState<number | null>(null);
  const top = Math.max(1, ...res.years.map((y) => y.paid));
  const at = sel != null && sel < res.years.length ? sel : null;
  const yr = at != null ? res.years[at] : null;
  return (
    <>
      <section ref={sectionRef} className={shell.sec} aria-labelledby="e3-yrs-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Every year</p>
          <h2 id="e3-yrs-h">Watch the sand run out.</h2>
          <p>Each bar is a year of EMIs: principal in teal, interest in sand. Early years are mostly sand; by the end it&apos;s nearly all principal.</p>
        </div>
        <div className={styles.yStage}>
          <div className={styles.yBars} style={vars({ "--n": res.years.length })}>
            {res.years.map((y, k) => (
              <button key={y.year} type="button" className={styles.yBar} aria-pressed={at === k} aria-label={`${y.year}: principal ${inr(y.principal)}, interest ${inr(y.interest)}`}
                onClick={() => setSel(at === k ? null : k)} style={vars({ "--h": y.paid / top, "--p": y.paid ? y.principal / y.paid : 0 })}>
                <i />
              </button>
            ))}
          </div>
        </div>
        <div className={styles.yAxis} aria-hidden><span>{res.years[0]?.year}</span><span>{res.years[res.years.length - 1]?.year}</span></div>
        <p className={styles.yRead} aria-live="polite">
          {yr
            ? <><b>{yr.year}</b>: principal {inr(yr.principal)}, interest <span className={styles.sandInk}>{inr(yr.interest)}</span>, still owed {inr(yr.bal)} ({yr.paidPct.toFixed(0)}% repaid)</>
            : "Tap a bar to read that year."}
        </p>
      </section>

      <details className={shell.table}>
        <summary>See the repayment schedule as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Principal</th><th>Interest</th><th>Total paid</th><th>Balance</th><th>Repaid</th></tr></thead>
            <tbody>
              {res.years.map((y) => (
                <tr key={y.year}><td>{y.year}</td><td>{inr(y.principal)}</td><td>{inr(y.interest)}</td><td>{inr(y.paid)}</td><td>{inr(y.bal)}</td><td>{y.paidPct.toFixed(0)}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

/** No Cost EMI as a price tag: the front shows the offer, the back shows what it really costs. */
function NoCost() {
  const nc = useNoCost();
  const { s, set, res } = nc;
  const [flipped, setFlipped] = useState(false);
  const num = (v: string, max: number) => clamp(+v || 0, 0, max);
  const price = clamp(s.price, 1000, 300000);
  return (
    <section className={shell.sec} aria-labelledby="e3-nc-h">
      <div className={shell.head}>
        <p className={shell.kicker}>No Cost EMI · 0%</p>
        <h2 id="e3-nc-h">Turn the tag over.</h2>
        <p>On a card purchase, the seller knocks the interest off upfront so your EMIs add up to the price. But GST on that interest and a processing fee still land on your statement.</p>
      </div>
      <div className={shell.split}>
        <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={shell.field}>
            <label className={shell.lab} htmlFor="e3-price">Product price</label>
            <div className={shell.money}>
              <span aria-hidden>₹</span>
              <input id="e3-price" type="number" inputMode="numeric" min={0} step={500} value={s.price} onChange={(e) => set({ price: num(e.target.value, 1e8) })} />
            </div>
            <input type="range" className={shell.range} min={1000} max={300000} step={500} aria-label="Price slider" value={price}
              style={vars({ "--t": (price - 1000) / 299000 })} onChange={(e) => set({ price: +e.target.value })} />
          </div>
          <div className={shell.field}>
            <span className={shell.lab} id="e3-nc-m">Months</span>
            <div className={shell.chips} role="radiogroup" aria-labelledby="e3-nc-m">
              {NOCOST_TENURES.map((m) => <button key={m} type="button" role="radio" className={shell.key} aria-checked={s.months === m} onClick={() => set({ months: m })}>{m}</button>)}
            </div>
          </div>
          <div className={styles.two}>
            <div className={shell.field}>
              <label className={shell.lab} htmlFor="e3-nc-rate">Bank&apos;s rate</label>
              <span className={shell.unit}>
                <input id="e3-nc-rate" type="number" inputMode="decimal" min={0} max={48} step={0.5} value={s.rate} onChange={(e) => set({ rate: num(e.target.value, 48) })} />
                <span aria-hidden>%</span>
              </span>
            </div>
            <div className={shell.field}>
              <label className={shell.lab} htmlFor="e3-nc-fee">Processing fee</label>
              <div className={shell.money}>
                <span aria-hidden>₹</span>
                <input id="e3-nc-fee" type="number" inputMode="numeric" min={0} step={1} value={s.fee} onChange={(e) => set({ fee: num(e.target.value, 1e6) })} />
              </div>
            </div>
            <div className={shell.field}>
              <label className={shell.lab} htmlFor="e3-nc-gst">GST</label>
              <span className={shell.unit}>
                <input id="e3-nc-gst" type="number" inputMode="decimal" min={0} max={28} step={1} value={s.gst} onChange={(e) => set({ gst: num(e.target.value, 28) })} />
                <span aria-hidden>%</span>
              </span>
            </div>
            <div className={shell.field}>
              <label className={shell.lab} htmlFor="e3-nc-cash">Pay-in-full discount</label>
              <div className={shell.money}>
                <span aria-hidden>₹</span>
                <input id="e3-nc-cash" type="number" inputMode="numeric" min={0} step={100} value={s.cashDisc} onChange={(e) => set({ cashDisc: num(e.target.value, 1e8) })} />
              </div>
            </div>
          </div>
          <ResetButton onReset={nc.reset} dirty={nc.dirty} className={shell.reset} />
        </form>

        <div className={styles.tagSide}>
          <button type="button" className={styles.tag} data-flipped={flipped || undefined} aria-pressed={flipped} onClick={() => setFlipped(!flipped)}
            aria-label={flipped ? "Show the offer side of the tag" : "Turn the tag over to see the real cost"}>
            <span className={styles.face} aria-hidden={flipped}>
              <small>No Cost EMI</small>
              <b>{inr(res.emi)}</b>
              <span>a month × {s.months}</span>
              <em>0% interest*</em>
              <i>Tap to turn over ↻</i>
            </span>
            <span className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
              <small>What it really costs</small>
              <dl>
                <div><dt>Price</dt><dd>{inr(s.price)}</dd></div>
                <div><dt>GST on interest</dt><dd>+{inr(res.gstTotal)}</dd></div>
                <div><dt>Fee with GST</dt><dd>+{inr(res.feeTotal)}</dd></div>
                <div data-total><dt>You pay</dt><dd>{inr(res.totalPaid)}</dd></div>
              </dl>
              <em>{res.vsFull <= 0.5 ? "Truly no cost" : `≈ ${res.effRate.toFixed(1)}% a year`}</em>
            </span>
            <span className={styles.hole} aria-hidden />
          </button>
          <p className={styles.ncOut} aria-live="polite">
            {res.vsFull <= 0.5
              ? <><b>Truly no cost.</b> With no GST on interest and no fee, you pay exactly the price.</>
              : s.cashDisc > 0
                ? <><b>Not quite free.</b> Paying in full costs {inr(res.payInFull)}; No Cost EMI costs {inr(res.totalPaid)}, {inr(res.vsFull)} more, like a loan at about <b>{res.effRate.toFixed(1)}% a year</b>.</>
                : <><b>Not quite free.</b> You pay {inr(res.extra)} over the price, like a loan at about <b>{res.effRate.toFixed(1)}% a year</b>. The bank lends {inr(res.loan)} after a {inr(res.discount)} discount.</>}
          </p>
        </div>
      </div>
    </section>
  );
}
