"use client";

import { useRef } from "react";
import { BASIC_MODES, BASICS, CTCS, PART_COLORS, PF_OPTIONS, useInHand } from "@/components/inhand/useInHand";
import { fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import ResetButton from "@/components/theme/ResetButton";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { LIMITS } from "@/lib/tax";
import type { InHandInputs, PfMode } from "@/lib/inhand";
import shell from "@/components/three/shell3d.module.css";
import styles from "./inhand3d.module.css";

const NOTES = [
  { t: "CTC is not salary", d: "Your employer's PF and gratuity sit inside the CTC but never reach your account each month. Gratuity only comes when you leave after 5 years." },
  { t: "Tax is spread out", d: "Your employer takes income tax as TDS in equal monthly parts. The tax on a bonus usually comes out of the month it's paid." },
  { t: "New regime", d: "₹75,000 standard deduction, and no tax up to ₹12 lakh of taxable income thanks to the rebate. HRA, 80C and 80D don't count." },
  { t: "Old regime", d: "₹50,000 standard deduction, plus HRA, 80C (your PF counts), 80D and professional tax." },
  { t: "A higher basic", d: "More PF and gratuity: a little less in-hand today, more savings for later." },
  { t: "Your slip may differ", d: "Meal cards, insurance premiums, NPS and other items on your pay slip can move the final figure." },
];

// bottom to top: what you keep, then what steps away
const ORDER = ["inhand", "bonus", "pt", "gratuity", "pf", "tax"] as const;

type I = ReturnType<typeof useInHand>;

/** The tower's slabs, bottom-up, each as a fraction of the CTC with its offset from the floor. */
function stack(res: I["res"]) {
  const out: (I["res"]["parts"][number] & { h: number; o: number; away: boolean; dir: number })[] = [];
  let acc = 0;
  ORDER.forEach((k, i) => {
    const part = res.parts.find((p) => p.key === k)!;
    const h = res.ctc ? part.amount / res.ctc : 0;
    if (h > 0.002) out.push({ ...part, h, o: acc, away: k !== "inhand" && k !== "bonus", dir: i % 2 ? 1 : -1 });
    acc += h;
  });
  return out;
}

/**
 * In-hand salary for the 3D theme: its own UI. Your CTC stands as a tower of slabs; scroll
 * and the PF, gratuity, tax and professional-tax slabs slide away, leaving what lands in your
 * account. The maths and saved inputs come from useInHand, the same as every other theme.
 */
export default function InHand3D() {
  const theme = useTheme();
  const motion = useMotion();
  const ih = useInHand();
  const { res } = ih;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const countEl = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const face = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  const startM = res.ctc / 12;
  const endM = Math.max(0, res.take.monthly);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.14, 0.66);
    el.style.setProperty("--y", y.toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const v = Math.round((startM - (startM - endM) * y) / 100) * 100;
    if (v !== shown.current) {
      shown.current = v;
      if (countEl.current) countEl.current.textContent = inr(v);
    }
  }, on && motion);
  useQuiet([desk, face], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  const slabs = stack(res);

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the CTC tower ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="ih4-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": 1, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.tower}>
              {slabs.map((x) => (
                <span key={x.key} className={styles.slab} data-away={x.away || undefined} data-dir={x.dir}
                  style={vars({ "--h": x.h, "--o": x.o, "--c": PART_COLORS[x.key], "--dir": x.dir })}>
                  <b data-f="front" /><b data-f="top" /><b data-f="side" />
                  <i className={styles.lbl}>{x.label} <b>{short(x.amount)}</b></i>
                </span>
              ))}
            </div>
            <p className={styles.tag}><b>{inr(endM)}</b> a month in your hand</p>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> In-hand salary · FY 2026-27</p>
              <h1 id="ih4-title"><span>Your CTC,</span><span className={shell.fx}>in your hand.</span></h1>
              <p className={shell.lede}>See what actually lands in your account each month once PF, gratuity, professional tax and income tax have taken their share.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Enter my CTC</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to peel the CTC</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{short(res.ctc)} CTC is {inr(startM)} a month on paper</p>
              <p className={shell.count}><span ref={countEl}>{inr(startM)}</span></p>
              <p className={shell.lede}>as PF, gratuity and tax step out of the way.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>In-hand every month · {res.regime} regime</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(endM)}</p>
              <p className={shell.lede}>You keep <b>{Math.round(res.share * 100)}%</b> of your CTC: {short(res.take.yearly)} a year{res.variable > 0 ? ", variable pay included" : ""}.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Make it mine <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="ih4-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your offer letter</p>
          <h2 id="ih4-desk-h">From CTC to credit.</h2>
        </div>
        <div className={shell.split}>
          <Controls ih={ih} />
          <Result ih={ih} />
        </div>
      </section>

      <section ref={face} className={shell.sec} aria-labelledby="ih4-face-h">
        <div className={shell.head}>
          <p className={shell.kicker}>New vs old regime</p>
          <h2 id="ih4-face-h">Less red, more green.</h2>
          <p className={shell.lede}>Both pillars are the same pay. Green is what you take home in a year, red is the tax each regime takes. Tap one to use it.</p>
        </div>
        <FaceOff ih={ih} />
      </section>

      <section className={shell.sec} aria-labelledby="ih4-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="ih4-notes-h">Reading your slip.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate, not tax advice. Your employer&apos;s payroll has the final word.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ ih }: { ih: I }) {
  const { s, set, res } = ih;
  const money = (key: "ctc" | "variable" | "hra" | "c80" | "d80", label: string, hint: string, step = 1000, max?: number) => (
    <div className={shell.field}>
      <label className={shell.lab} htmlFor={`ih4-${key}`}>{label} <span className={shell.hint}>{hint}</span></label>
      <div className={shell.money}>
        <span aria-hidden>₹</span>
        <input id={`ih4-${key}`} type="number" inputMode="numeric" min={0} max={max} step={step} value={s[key]}
          onChange={(e) => set({ [key]: Math.max(0, Math.min(max ?? Infinity, +e.target.value || 0)) } as Partial<InHandInputs>)} />
      </div>
    </div>
  );
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <span className={shell.lab} id="ih4-reg">Tax regime</span>
        <div className={shell.seg} role="group" aria-labelledby="ih4-reg" data-right={s.regime === "old" || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={s.regime === "new"} onClick={() => set({ regime: "new" })}>New</button>
          <button type="button" aria-pressed={s.regime === "old"} onClick={() => set({ regime: "old" })}>Old</button>
        </div>
      </div>

      {money("ctc", "Yearly CTC", "with variable pay", 10000)}
      <div className={shell.chips} style={{ marginTop: -10 }}>
        {CTCS.map((c) => <button key={c} type="button" aria-pressed={s.ctc === c} onClick={() => set({ ctc: c })}>{short(c).replace(".00", "")}</button>)}
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="ih4-basic-how">Basic salary <span className={shell.hint}>{ih.basicShare.toFixed(1)}% of CTC · {inr(res.basic / 12)} a month</span></span>
        <div className={shell.chips} role="group" aria-labelledby="ih4-basic-how">
          {BASIC_MODES.map((m) => <button key={m.id} type="button" aria-pressed={s.basicMode === m.id} onClick={() => ih.switchBasic(m.id)}>{m.label}</button>)}
        </div>
        {s.basicMode === "pct" ? (
          <>
            <input id="ih4-basic" className={shell.range} type="range" min={10} max={70} step={1} value={Math.min(70, Math.max(10, s.basicPct))}
              aria-label={`Basic salary: ${s.basicPct}% of CTC`}
              style={vars({ "--t": (Math.min(70, Math.max(10, s.basicPct)) - 10) / 60 })}
              onChange={(e) => set({ basicPct: +e.target.value })} />
            <div className={shell.chips}>
              {BASICS.map((b) => <button key={b} type="button" aria-pressed={s.basicPct === b} onClick={() => set({ basicPct: b })}>{b}%</button>)}
            </div>
          </>
        ) : (
          <>
            <div className={shell.money}>
              <span aria-hidden>₹</span>
              <input id="ih4-basic" type="number" inputMode="numeric" min={0} step={s.basicMode === "m" ? 500 : 5000} value={s.basicAmt}
                aria-label={`Basic salary ${s.basicMode === "m" ? "a month" : "a year"}`}
                onChange={(e) => set({ basicAmt: Math.max(0, +e.target.value || 0) })} />
            </div>
            <p className={shell.under}>
              {s.basicMode === "m" ? `${inr(res.basic)} a year` : `${inr(res.basic / 12)} a month`}
              {res.basic < (s.basicMode === "m" ? s.basicAmt * 12 : s.basicAmt) - 1 ? ", capped at your fixed pay" : ""}.
            </p>
          </>
        )}
      </div>

      {money("variable", "Variable pay / bonus", "a year, inside the CTC", 10000, s.ctc)}

      <div className={shell.field}>
        <span className={shell.lab} id="ih4-pf">Provident fund <span className={shell.hint}>{inr(res.employeePf / 12)} a month each</span></span>
        <div className={shell.chips} role="group" aria-labelledby="ih4-pf">
          {PF_OPTIONS.map((o) => <button key={o.id} type="button" aria-pressed={s.pf === o.id} onClick={() => set({ pf: o.id as PfMode })}>{o.label}</button>)}
        </div>
      </div>

      <label className={shell.switch}>
        <input type="checkbox" checked={s.gratuity} onChange={(e) => set({ gratuity: e.target.checked })} />
        <i aria-hidden />
        <span>Gratuity is in my CTC <span className={shell.hint}>4.81% of basic</span></span>
      </label>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="ih4-pt">Professional tax <span className={shell.hint}>at most ₹2,500 a year; ₹0 in Delhi, UP, Haryana</span></label>
        <div className={shell.seg} role="group" aria-label="Professional tax period" data-right={s.ptPeriod === "y" || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={s.ptPeriod === "m"} onClick={() => ih.switchPt("m")}>Monthly</button>
          <button type="button" aria-pressed={s.ptPeriod === "y"} onClick={() => ih.switchPt("y")}>Yearly</button>
        </div>
        <span className={shell.unit}>
          <input id="ih4-pt" type="number" inputMode="numeric" min={0} max={ih.ptMax} step={s.ptPeriod === "y" ? 100 : 10} value={s.pt}
            onChange={(e) => set({ pt: Math.max(0, Math.min(ih.ptMax, +e.target.value || 0)) })} />
          <span aria-hidden>₹ {s.ptPeriod === "y" ? "a year" : "a month"}</span>
        </span>
      </div>

      {s.regime === "old" && (
        <>
          {money("hra", "Tax-free HRA", "a year")}
          {money("c80", "Other 80C", `your PF of ${short(res.employeePf)} already counts`, 1000, LIMITS.c80)}
          {money("d80", "80D health insurance", "a year", 1000, LIMITS.d80)}
        </>
      )}
      <ResetButton onReset={ih.reset} dirty={ih.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ ih }: { ih: I }) {
  const { res, parts, regimeTip } = ih;
  const t = res.take;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      {!res.valid ? <p className={shell.sub}>Enter your CTC to see your in-hand salary.</p> : (
        <>
          <div aria-live="polite">
            <p className={shell.k}>In-hand every month</p>
            <p className={`${shell.big} ${shell.fx}`}>{inr(t.monthly)}</p>
            <p className={shell.sub}>{res.variable > 0 ? <>Plus <b>{inr(t.bonusNet)}</b> of variable pay after tax. </> : null}You keep {Math.round(res.share * 100)}% of your CTC.</p>
          </div>

          <div className={styles.bar} role="img" aria-label={parts.map((p) => `${p.label} ${inr(p.amount)}`).join(", ")}>
            {parts.map((p) => <i key={p.key} style={{ flexGrow: p.amount, background: PART_COLORS[p.key] }} />)}
          </div>
          <ul className={styles.legend}>
            {parts.map((p) => (
              <li key={p.key}><i style={{ background: PART_COLORS[p.key] }} /><span>{p.label}</span><b>{short(p.amount)}</b></li>
            ))}
          </ul>

          <dl className={shell.stats}>
            <div><dt>Gross a month</dt><dd>{inr(res.gross / 12)}</dd></div>
            <div><dt>Your PF</dt><dd data-neg>− {inr(res.employeePf / 12)}</dd></div>
            <div><dt>Income tax (TDS)</dt><dd data-neg>− {inr(t.monthlyTax)}</dd></div>
            <div><dt>Professional tax</dt><dd data-neg>− {inr(res.pt / 12)}</dd></div>
            <div data-wide><dt>Take-home in a year</dt><dd data-pos>{inr(t.yearly)}</dd></div>
          </dl>
          <p className={shell.notice}><b>Regime:</b> {regimeTip}</p>
        </>
      )}
    </section>
  );
}

/** Two pillars, one per regime: take-home below, tax on top. Tap one to switch to it. */
function FaceOff({ ih }: { ih: I }) {
  const { s, set, res } = ih;
  const both = res.regime === "new" ? [res.take, res.other] : [res.other, res.take];
  const top = Math.max(...both.map((r) => r.yearly + r.tax), 1) * 1.08;
  return (
    <div className={styles.face}>
      <div className={styles.pillars}>
        {both.map((r) => (
          <button key={r.regime} type="button" className={styles.pillarWrap} aria-pressed={s.regime === r.regime}
            data-best={res.better === r.regime || undefined} onClick={() => set({ regime: r.regime })}
            style={vars({ "--k": Math.max(0, r.yearly) / top, "--t": r.tax / top })}
            aria-label={`${r.regime} regime: ${inr(r.monthly)} a month in hand, ${inr(r.tax)} tax a year`}>
            <span className={styles.pillar}>
              <span className={styles.keep} />
              <span className={styles.taxCap} />
            </span>
            <span className={styles.cap}><b>{inr(r.monthly)}</b><small>a month</small></span>
            <span className={styles.pName}>{r.regime === "new" ? "New" : "Old"} regime{res.better === r.regime ? " · better" : ""}<small>tax {short(r.tax)} a year</small></span>
          </button>
        ))}
      </div>
    </div>
  );
}
