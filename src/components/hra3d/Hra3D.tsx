"use client";

import { useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { SLABS, useHra } from "@/components/hra/useHra";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { METRO_CITIES, OTHER_CITY, type HraInputs } from "@/lib/hra";
import shell from "@/components/three/shell3d.module.css";
import styles from "./hra3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "Old regime only", d: "HRA exemption isn't available in the new tax regime. Use the income tax calculator to see which regime suits you." },
  { t: "Eight cities get 50%", d: "From FY 2026-27: Delhi, Mumbai, Kolkata and Chennai, joined by Bengaluru, Hyderabad, Pune and Ahmedabad. Everywhere else is 40%." },
  { t: "“Salary” here", d: "Basic pay plus DA that counts for retirement benefits (and commission as a fixed % of turnover), only for the months you paid rent." },
  { t: "Keep proof", d: "Rent receipts and the rental agreement. If rent is over ₹1 lakh a year, your employer needs your landlord's PAN." },
  { t: "Rent to parents", d: "Allowed if they own the house and declare the rent as income. You can't claim HRA for a house you own and live in." },
  { t: "No HRA in salary?", d: "Section 80GG allows a deduction of up to ₹5,000 a month for rent, with its own conditions." },
];

type H = ReturnType<typeof useHra>;

/**
 * HRA calculator for the 3D theme: its own UI. Scroll and a little house fills with the part
 * of your HRA that's tax-free. Then the three limits stand as pillars with a lid laid across
 * them: it rests on the lowest one, and that's your exemption. Drag the rent pillar to try
 * another rent. The maths and saved inputs come from useHra, the same as every other theme.
 */
export default function Hra3D() {
  const theme = useTheme();
  const motion = useMotion();
  const h = useHra();
  const { res, spanText } = h;
  const on = theme === "3d";
  const share = res.hraY ? res.exempt / res.hraY : 0;

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const pctEl = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const limits = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.12, 0.68);
    el.style.setProperty("--y", y.toFixed(4));
    el.style.setProperty("--f", (y * share).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const k = Math.round(y * share * 100);
    if (k !== shown.current) {
      shown.current = k;
      if (pctEl.current) pctEl.current.textContent = `${k}%`;
    }
  }, on && motion);
  useQuiet([desk, limits], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the house fills ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="h4-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": 1, "--f": share, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.house}>
              <span className={styles.wall} data-f="front"><i /><b className={styles.door} /></span>
              <span className={styles.wall} data-f="back"><i /></span>
              <span className={styles.wall} data-f="left"><i /><b className={styles.win} /></span>
              <span className={styles.wall} data-f="right"><i /><b className={styles.win} /></span>
              <span className={styles.roof} data-f="a" />
              <span className={styles.roof} data-f="b" />
              <span className={styles.gable} data-f="front" />
              <span className={styles.gable} data-f="back" />
            </div>
            <p className={styles.tag}><b>{inr(res.exempt)}</b> tax-free</p>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> HRA calculator · FY 2026-27</p>
              <h1 id="h4-title"><span>Your rent,</span><span className={shell.fx}>tax-free.</span></h1>
              <p className={shell.lede}>Find out how much of your house rent allowance is exempt from tax, which rule limits it, and how much tax it saves.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Check my HRA</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to fill the house</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{inr(res.hraY)} of HRA {spanText}</p>
              <p className={shell.count}><span ref={pctEl}>0%</span></p>
              <p className={shell.lede}>of it rising out of reach of the taxman.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>Tax-free HRA {spanText}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.exempt)}</p>
              <p className={shell.lede}>{Math.round(share * 100)}% of your HRA. That saves about <b>{inr(res.taxSaved)}</b> in tax.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Enter my rent <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="h4-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your salary slip</p>
          <h2 id="h4-desk-h">Fill in the house.</h2>
        </div>
        <div className={shell.split}>
          <Controls h={h} />
          <Result h={h} />
        </div>
      </section>

      <section ref={limits} className={shell.sec} aria-labelledby="h4-lim-h">
        <div className={shell.head}>
          <p className={shell.kicker}>The three limits</p>
          <h2 id="h4-lim-h">The lid rests on the lowest.</h2>
          <p className={shell.lede}>Your exemption is the smallest of these three. Drag the rent pillar to see what more or less rent would do.</p>
        </div>
        <Pillars h={h} />
      </section>

      <section className={shell.sec} aria-labelledby="h4-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="h4-notes-h">Before you claim.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate, not tax advice. Your employer works out the final exemption from the documents you submit.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ h }: { h: H }) {
  const { s, set, per, switchPeriod } = h;
  const field = (key: "basic" | "da" | "hra" | "rent", label: string, hint: string) => (
    <div className={shell.field}>
      <label className={shell.lab} htmlFor={`h4-${key}`}>{label} <span className={shell.hint}>{hint}</span></label>
      <div className={shell.money}>
        <span aria-hidden>₹</span>
        <input id={`h4-${key}`} type="number" inputMode="numeric" min={0} step={500} value={s[key]}
          onChange={(e) => set({ [key]: Math.max(0, +e.target.value || 0) } as Partial<HraInputs>)} />
      </div>
    </div>
  );
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={styles.two}>
        <div className={shell.field}>
          <span className={shell.lab} id="h4-per">Amounts are</span>
          <div className={shell.seg} role="group" aria-labelledby="h4-per" data-right={s.period === "y" || undefined}>
            <span aria-hidden />
            <button type="button" aria-pressed={s.period === "m"} onClick={() => switchPeriod("m")}>Monthly</button>
            <button type="button" aria-pressed={s.period === "y"} onClick={() => switchPeriod("y")}>Yearly</button>
          </div>
        </div>
        {s.period === "m" && (
          <div className={shell.field}>
            <label className={shell.lab} htmlFor="h4-months">Months renting</label>
            <span className={shell.unit}>
              <input id="h4-months" type="number" inputMode="numeric" min={1} max={12} value={s.months}
                onChange={(e) => set({ months: Math.round(clamp(+e.target.value || 1, 1, 12)) })} />
            </span>
          </div>
        )}
      </div>
      {field("basic", "Basic salary", per)}
      {field("da", "Dearness allowance", `${per}, if it counts for retirement`)}
      {field("hra", "HRA received", per)}
      {field("rent", "Rent you pay", per)}
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="h4-city">City you live in</label>
        <select id="h4-city" className={styles.select} value={s.city} onChange={(e) => set({ city: e.target.value })}>
          {METRO_CITIES.map((c) => <option key={c} value={c}>{c} (50%)</option>)}
          <option value={OTHER_CITY}>Any other city (40%)</option>
        </select>
        <p className={shell.under}>Only the city limits count, not suburbs or satellite towns like Gurugram, Noida or Thane.</p>
      </div>
      <ResetButton onReset={h.reset} dirty={h.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ h }: { h: H }) {
  const { s, set, res, spanText, tip } = h;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>Tax-free HRA {spanText}</p>
        <p className={`${shell.big} ${shell.fx}`}>{inr(res.exempt)}</p>
        <p className={shell.sub}>Taxable HRA: <b>{inr(res.taxable)}</b> of {inr(res.hraY)} received</p>
      </div>
      <div className={styles.meter} role="img" aria-label={`${res.hraY ? Math.round((res.exempt / res.hraY) * 100) : 0}% of HRA is tax-free`}
        style={vars({ "--m": res.hraY ? res.exempt / res.hraY : 0 })}>
        <span className={styles.bricks}>{Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < Math.round((res.hraY ? res.exempt / res.hraY : 0) * 10) || undefined} />)}</span>
        <b>{res.hraY ? Math.round((res.exempt / res.hraY) * 100) : 0}% tax-free</b>
      </div>
      <div className={shell.field}>
        <span className={shell.lab} id="h4-slab">Your tax slab <span className={shell.hint}>old regime</span></span>
        <div className={shell.chips} role="group" aria-labelledby="h4-slab">
          {SLABS.map((t) => <button key={t} type="button" aria-pressed={s.slab === t} onClick={() => set({ slab: t })}>{t}%</button>)}
        </div>
      </div>
      <dl className={shell.stats}>
        <div><dt>Tax saved</dt><dd data-pos>{inr(res.taxSaved)}</dd></div>
        <div><dt>Salary for the rule</dt><dd>{short(res.salary)}</dd></div>
      </dl>
      <p className={shell.notice}><b>Tip:</b> {tip}</p>
    </section>
  );
}

/** Three pillars, one per limit, and a lid at the height of the lowest. The rent pillar drags. */
function Pillars({ h }: { h: H }) {
  const { s, set, res } = h;
  const k = s.period === "m" ? Math.max(1, Math.min(12, Math.round(s.months))) : 1;
  const hraR = res.rules.find((r) => r.key === "hra")!.value;
  const capR = res.rules.find((r) => r.key === "cap")!.value;
  // fixed by the two limits rent can't move, so the rent pillar follows the pointer
  const top = Math.max(hraR, capR, 1) * 1.5;
  const box = useRef<HTMLDivElement>(null);

  const setRule = (v: number) => {
    const rentY = clamp(v, 0, top) + 0.1 * res.salary;
    set({ rent: Math.round(rentY / k / 500) * 500 });
  };
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const hgt = box.current?.getBoundingClientRect().height || 300;
    const v0 = res.rules.find((r) => r.key === "rent")!.value;
    drag(e, (_dx, dy) => setRule(v0 - (dy / hgt) * top));
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (d == null) return;
    e.preventDefault();
    set({ rent: Math.max(0, s.rent + d * (s.period === "m" ? 1000 : 12000)) });
  };

  return (
    <div className={styles.limits}>
      <div ref={box} className={styles.pillars} style={vars({ "--lid": Math.min(1, res.exempt / top) })}>
        {res.rules.map((r) => (
          <div key={r.key} className={styles.pillarWrap} data-on={r.key === res.limiting || undefined} data-k={r.key}
            style={vars({ "--h": Math.min(1, r.value / top) })}>
            <span className={styles.pillar}><i /></span>
            {r.key === "rent" ? (
              <button type="button" className={styles.grip} onPointerDown={down} onKeyDown={key}
                aria-label={`Rent you pay: ${inr(s.rent)} ${s.period === "m" ? "a month" : "a year"}. Use the arrow keys or drag to change it.`}>
                <b>{short(r.value)}</b>
              </button>
            ) : <p className={styles.cap}><b>{short(r.value)}</b></p>}
            <p className={styles.pName}>{r.label}</p>
          </div>
        ))}
        <span className={styles.lid} aria-hidden><b>{short(res.exempt)} exempt</b></span>
      </div>
      <p className={styles.rentNow}>Rent: <b>{inr(s.rent)}</b> {s.period === "m" ? "a month" : "a year"}</p>
    </div>
  );
}
