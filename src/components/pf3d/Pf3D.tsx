"use client";

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { usePf } from "@/components/pf/usePf";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { CEILINGS, TAX_FREE_CONTRIB, type PfBase } from "@/lib/pf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./pf3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const VPF_MAX = 30;
const NOTES = [
  { t: "Interest is 8.25%", d: "For FY 2025-26, the same as the year before. It's set every year, so long projections are estimates." },
  { t: "Where your employer's 12% goes", d: "8.33% of wages up to the ceiling goes to EPS for your pension. Only the rest reaches your PF account." },
  { t: "Wage ceiling", d: "Reports say it rose from ₹15,000 to ₹25,000 from 17 September 2026. Check your payslip or the EPFO site to confirm which applies to you." },
  { t: "VPF", d: "Put in more than 12% at the same interest rate. Your employer doesn't match it." },
  { t: "Tax", d: "Tax-free at withdrawal after 5 years of service. Interest on your own contributions above ₹2.5 lakh a year is taxable." },
  { t: "EPS pension", d: "Starts at 58 (reduced if taken from 50) and needs 10 years of service. Service across jobs adds up if you transfer your PF." },
];

type P = ReturnType<typeof usePf>;

/**
 * PF calculator for the 3D theme: its own UI. Scroll and a glass reservoir fills year by year
 * in three layers: your money, your employer's and interest. Each month's contribution splits
 * into columns with a VPF dial you turn, and the years stand as bars you scrub through.
 * The maths and saved inputs come from usePf, the same as every other theme.
 */
export default function Pf3D() {
  const theme = useTheme();
  const motion = useMotion();
  const pf = usePf();
  const { s, res } = pf;
  const on = theme === "3d";
  const n = Math.max(1, res.rows.length);

  // cumulative layers per year, as shares of the final corpus
  const layers = useMemo(() => {
    const top = res.corpus || 1;
    const out: Layer[] = [];
    let you = 0, emp = 0;
    for (const r of res.rows) {
      you += r.you; emp += r.employer;
      out.push({ age: r.age, bal: r.balance, lvl: r.balance / top, a: you / r.balance, b: (you + emp) / r.balance });
    }
    return out;
  }, [res]);

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const ageEl = useRef<HTMLSpanElement>(null);
  const balEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const month = useRef<HTMLElement>(null);
  const years = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el || !layers.length) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.12, 0.68) * (n - 1);
    const k = Math.floor(y), f = y - k;
    const L0 = layers[k], L1 = layers[Math.min(n - 1, k + 1)];
    const mix = (a: number, b: number) => (a + (b - a) * f).toFixed(4);
    el.style.setProperty("--lvl", mix(L0.lvl, L1.lvl));
    el.style.setProperty("--a", mix(L0.a, L1.a));
    el.style.setProperty("--b", mix(L0.b, L1.b));
    el.style.setProperty("--pour", String(1 - rise(p, 0.68, 0.74)));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const at = Math.round(y);
    if (at !== shown.current) {
      shown.current = at;
      if (ageEl.current) ageEl.current.textContent = String(layers[at].age);
      if (balEl.current) balEl.current.textContent = inr(layers[at].bal);
    }
  }, on && motion && layers.length > 0);
  useQuiet([desk, month, years], on);

  const last = layers[layers.length - 1];
  const still: Record<string, number> = last ? { "--lvl": 1, "--a": last.a, "--b": last.b, "--pour": 0, "--done": 1 } : {};
  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the reservoir fills ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="p3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars(still)}>
          <div className={styles.tankWrap} aria-hidden>
            <div className={styles.pipes}>
              <span data-c="you"><b>You</b></span>
              <span data-c="emp"><b>Employer</b></span>
              <span data-c="int"><b>Interest</b></span>
            </div>
            <div className={styles.tank}>
              <div className={styles.water}><i /></div>
              <div className={styles.glass} />
              <span className={styles.tag}>{short(res.corpus)}</span>
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Employees&apos; Provident Fund</p>
              <h1 id="p3-title"><span>Three streams.</span><span className={shell.fx}>One retirement.</span></h1>
              <p className={shell.lede}>Every month you put in 12%, your employer adds theirs, and interest pours in on top. Watch your PF fill up until you retire.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Fill mine</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to open the taps</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{s.rate}% interest · {s.hike}% pay rise a year</p>
              <p className={shell.count}>Age <span ref={ageEl}>{s.age + 1}</span></p>
              <p className={shell.lede}>Your PF holds <b ref={balEl}>₹0</b>. Watch the top layer: by the end, interest is usually the biggest part.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>Your PF at {s.retire}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.corpus)}</p>
              <p className={shell.lede}>
                Plus an EPS pension {res.pension > 0 ? <>of <b>{inr(res.pension)}</b> a month from 58.</> : "once you have 10 years of service."}
              </p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the details <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="p3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your account</p>
          <h2 id="p3-desk-h">Fill in the passbook.</h2>
        </div>
        <div className={shell.split}>
          <Controls pf={pf} />
          <Result pf={pf} />
        </div>
      </section>

      <Month pf={pf} sectionRef={month} />
      <Years pf={pf} layers={layers} sectionRef={years} />

      <section className={shell.sec} aria-labelledby="p3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="p3-notes-h">From the EPFO rulebook.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate. Interest is credited once a year at the rate EPFO declares, and pay rises won&apos;t be the same every year.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ pf }: { pf: P }) {
  const { s, set } = pf;
  const int = (v: string, lo: number, hi: number) => clamp(Math.round(+v) || lo, lo, hi);
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="p3-basic">Monthly basic + DA</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="p3-basic" type="number" inputMode="numeric" min={0} step={500} value={s.basic} onChange={(e) => set({ basic: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>
      <div className={styles.three}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="p3-age">Your age</label>
          <span className={shell.unit}><input id="p3-age" type="number" inputMode="numeric" min={15} max={59} value={s.age}
            onChange={(e) => { const a = int(e.target.value, 15, 59); set({ age: a, retire: Math.max(a + 1, s.retire) }); }} /></span>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="p3-ret">Retire at</label>
          <span className={shell.unit}><input id="p3-ret" type="number" inputMode="numeric" min={s.age + 1} max={60} value={s.retire}
            onChange={(e) => set({ retire: Math.max(s.age + 1, int(e.target.value, 16, 60)) })} /></span>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="p3-past">Years in EPF</label>
          <span className={shell.unit}><input id="p3-past" type="number" inputMode="numeric" min={0} max={40} value={s.pastService}
            onChange={(e) => set({ pastService: int(e.target.value, 0, 40) })} /></span>
        </div>
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="p3-bal">Current EPF balance</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="p3-bal" type="number" inputMode="numeric" min={0} step={1000} value={s.balance} onChange={(e) => set({ balance: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>
      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="p3-rate">Interest</label>
          <span className={shell.unit}>
            <input id="p3-rate" type="number" inputMode="decimal" min={0} max={15} step={0.05} value={s.rate} onChange={(e) => set({ rate: clamp(+e.target.value || 0, 0, 15) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="p3-hike">Pay rise</label>
          <span className={shell.unit}>
            <input id="p3-hike" type="number" inputMode="decimal" min={0} max={30} step={0.5} value={s.hike} onChange={(e) => set({ hike: clamp(+e.target.value || 0, 0, 30) })} />
            <span aria-hidden>%/yr</span>
          </span>
        </div>
      </div>
      <ResetButton onReset={pf.reset} dirty={pf.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ pf }: { pf: P }) {
  const { s, res } = pf;
  const parts = res.corpus ? [
    { k: "You", v: res.you, c: "you" },
    { k: "Employer", v: res.employer, c: "emp" },
    { k: s.balance > 0 ? "Interest + balance" : "Interest", v: res.corpus - res.you - res.employer, c: "int" },
  ] : [];
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result" aria-live="polite">
      <p className={shell.k}>Your PF at retirement</p>
      <p className={`${shell.big} ${shell.fx}`}>{inr(res.corpus)}</p>
      <p className={shell.sub}>after {res.rows.length} {res.rows.length === 1 ? "year" : "years"}, at {s.rate}% interest</p>

      {parts.length > 0 && (
        <div className={styles.ingots}>
          {parts.map((x) => (
            <div key={x.k} className={styles.ingot} data-c={x.c} style={vars({ "--w": x.v / res.corpus })}>
              <i aria-hidden />
              <span>{x.k}</span><b>{short(x.v)}</b>
            </div>
          ))}
        </div>
      )}

      <div className={styles.pension}>
        <span className={styles.gauge} aria-hidden style={vars({ "--g": res.pension > 0 ? Math.min(1, res.service / 35) : 0 })}><i /></span>
        <div>
          <p className={shell.k}>EPS pension from 58</p>
          <b>{res.pension > 0 ? `${inr(res.pension)} a month` : "Needs 10 years"}</b>
          <small>
            {res.pension > 0
              ? `${res.service} years of service × pay capped at ${short(s.ceiling)} ÷ 70${res.service > 35 ? " (35 years max)" : ""}.`
              : `You'd have ${res.service} years of service. EPS pension needs at least 10.`}
          </small>
        </div>
      </div>
      {res.overTaxLimit && <p className={shell.notice}>Your contributions go over {short(TAX_FREE_CONTRIB)} a year at some point, so interest on the extra is taxable each year.</p>}
    </section>
  );
}

/** This month's contribution as four columns, with a VPF dial you turn. */
function Month({ pf, sectionRef }: { pf: P; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { s, set, res } = pf;
  const f = res.first;
  const cols = [
    { k: "You, 12%", v: f.you, c: "you" },
    { k: `VPF, ${s.vpf}%`, v: f.vpf, c: "vpf" },
    { k: "Employer to EPF", v: f.employer, c: "emp" },
    { k: "Employer to EPS", v: f.eps, c: "eps" },
  ];
  const top = Math.max(1, ...cols.map((c) => c.v));
  const into = f.you + f.vpf + f.employer;
  const vpf = clamp(s.vpf, 0, VPF_MAX);

  const turn = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const v0 = vpf;
    drag(e, (dx, dy) => set({ vpf: clamp(Math.round(v0 + (dx - dy) / 8), 0, VPF_MAX) }));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (d == null) return;
    e.preventDefault();
    set({ vpf: clamp(vpf + d, 0, VPF_MAX) });
  };

  return (
    <section ref={sectionRef} className={shell.sec} aria-labelledby="p3-month-h">
      <div className={shell.head}>
        <p className={shell.kicker}>This month</p>
        <h2 id="p3-month-h">Where each rupee goes.</h2>
        <p>Your {inr(s.basic)} of basic + DA, split the way your payslip does it. The last column never reaches your PF: it goes to EPS for your pension.</p>
      </div>
      <div className={styles.monthGrid}>
        <div className={styles.colStage}>
          <div className={styles.cols}>
            {cols.map((c) => (
              <div key={c.c} className={styles.col} data-c={c.c} style={vars({ "--h": c.v / top })}>
                <span className={styles.block}><i /></span>
                <b>{inr(c.v)}</b>
                <span className={styles.colLab}>{c.k}</span>
              </div>
            ))}
          </div>
          <p className={styles.into} aria-live="polite">Into your PF account: <b>{inr(into)}</b> a month</p>
        </div>

        <div className={`${shell.panel} ${shell.form}`}>
          <div className={styles.knobRow}>
            <div className={styles.knob} role="slider" tabIndex={0} aria-label="Voluntary PF" aria-valuemin={0} aria-valuemax={VPF_MAX} aria-valuenow={vpf}
              aria-valuetext={`${vpf}% VPF, ${inr(f.vpf)} a month`} onPointerDown={turn} onKeyDown={key}
              style={vars({ "--v": vpf / VPF_MAX })}>
              <span className={styles.dial}><i /></span>
              <b>{vpf}%</b>
            </div>
            <div>
              <span className={shell.lab}>VPF dial</span>
              <p className={shell.under}>Drag the dial, or use the arrow keys. VPF earns the same interest; your employer doesn&apos;t match it.</p>
              <span className={shell.unit}>
                <input type="number" inputMode="decimal" aria-label="VPF percent" min={0} max={88} step={1} value={s.vpf} onChange={(e) => set({ vpf: clamp(+e.target.value || 0, 0, 88) })} />
                <span aria-hidden>%</span>
              </span>
            </div>
          </div>
          <div className={shell.field}>
            <span className={shell.lab} id="p3-base">PF is worked out on</span>
            <div className={shell.seg} role="group" aria-labelledby="p3-base" data-right={s.base === "capped" || undefined}>
              <span aria-hidden />
              {([["full", "Full basic + DA"], ["capped", `Capped at ${short(s.ceiling)}`]] as [PfBase, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={s.base === v} onClick={() => set({ base: v })}>{l}</button>
              ))}
            </div>
          </div>
          <div className={shell.field}>
            <span className={shell.lab} id="p3-ceil">Wage ceiling <span className={shell.hint}>for EPS and capped PF</span></span>
            <div className={shell.seg} role="group" aria-labelledby="p3-ceil" data-right={s.ceiling === CEILINGS[1].v || undefined}>
              <span aria-hidden />
              {CEILINGS.map((c) => (
                <button key={c.v} type="button" aria-pressed={s.ceiling === c.v} onClick={() => set({ ceiling: c.v })}>{c.label}<small>{c.note}</small></button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type Layer = { age: number; bal: number; lvl: number; a: number; b: number };

/** The balance at every age as stacked bars. Drag across, or tap, to read a year. */
function Years({ pf, layers, sectionRef }: { pf: P; layers: Layer[]; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { res } = pf;
  const [sel, setSel] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const at = sel != null ? Math.min(sel, layers.length - 1) : layers.length - 1;
  const row = res.rows[at];

  const pick = (x: number) => {
    const r = box.current?.getBoundingClientRect();
    if (r && layers.length) setSel(clamp(Math.floor(((x - r.left) / r.width) * layers.length), 0, layers.length - 1));
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const x0 = e.clientX;
    pick(x0);
    drag(e, (dx) => pick(x0 + dx));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d == null) return;
    e.preventDefault();
    setSel(clamp(at + d, 0, layers.length - 1));
  };

  if (!row) return null;
  return (
    <>
      <section ref={sectionRef} className={shell.sec} aria-labelledby="p3-years-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Year by year</p>
          <h2 id="p3-years-h">Scrub through your career.</h2>
          <p>Each bar is your PF at that age: your money at the bottom, your employer&apos;s in the middle and interest on top. Drag across the bars to move through the years.</p>
        </div>
        <div ref={box} className={styles.scrub} role="slider" tabIndex={0} aria-label="Age"
          aria-valuemin={layers[0].age} aria-valuemax={layers[layers.length - 1].age} aria-valuenow={row.age}
          aria-valuetext={`Age ${row.age}: balance ${inr(row.balance)}`} onPointerDown={down} onKeyDown={key}>
          <div className={styles.scrubIn} style={vars({ "--n": layers.length })}>
            {layers.map((l, k) => (
              <span key={l.age} className={styles.sbar} data-on={k === at || undefined} style={vars({ "--h": l.lvl, "--a": l.a, "--b": l.b })} />
            ))}
          </div>
        </div>
        <div className={styles.scrubAxis} aria-hidden><span>Age {layers[0].age}</span><span>Age {layers[layers.length - 1].age}</span></div>
        <dl className={`${shell.stats} ${styles.scrubStats}`} aria-live="polite">
          <div><dt>Age {row.age} balance</dt><dd>{inr(row.balance)}</dd></div>
          <div><dt>Basic + DA then</dt><dd>{inr(row.basic)}/mo</dd></div>
          <div><dt>Put in that year</dt><dd>{inr(row.you + row.employer)}</dd></div>
          <div><dt>Interest that year</dt><dd data-pos>+{inr(row.interest)}</dd></div>
        </dl>
      </section>

      <details className={shell.table}>
        <summary>See every year as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Age</th><th>Basic + DA</th><th>You</th><th>Employer</th><th>Interest</th><th>Balance</th></tr></thead>
            <tbody>
              {res.rows.map((r) => (
                <tr key={r.year}><td>{r.age}</td><td>{inr(r.basic)}/mo</td><td>{inr(r.you)}</td><td>{inr(r.employer)}</td><td>{inr(r.interest)}</td><td>{inr(r.balance)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
