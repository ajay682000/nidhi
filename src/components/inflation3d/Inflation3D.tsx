"use client";

import { useRef } from "react";
import { AMOUNT_PRESETS, YEAR_PRESETS, pct, useInflation, yrs } from "@/components/inflation/useInflation";
import City3D from "@/components/three/City3D";
import { fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import ResetButton from "@/components/theme/ResetButton";
import { RATE_PRESETS } from "@/lib/inflation";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./inflation3d.module.css";

const NOTES = [
  { t: "It compounds", d: "At 6% a year, prices don't rise 60% in ten years but about 79%: each year's rise is on top of the last." },
  { t: "Your own rate", d: "The RBI aims for 4% retail inflation, but school fees, health care and rent often rise 8 to 12% a year." },
  { t: "Real return", d: "What your money earns above inflation. A 7% FD against 6% inflation adds under 1% a year to your buying power, less after tax." },
  { t: "Plan in future rupees", d: "For goals years away, grow today's cost by inflation first, then work out what to invest." },
];

type I = ReturnType<typeof useInflation>;

/**
 * Inflation for the 3D theme: its own UI. A banknote floats in space and shrinks as you scroll
 * through the years, leaving a ghost of its old size: what it still buys. Then each year's price
 * stands as a bar in a small city. Maths and saved inputs come from useInflation.
 */
export default function Inflation3D() {
  const theme = useTheme();
  const motion = useMotion();
  const inf = useInflation();
  const { s, res } = inf;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const costEl = useRef<HTMLSpanElement>(null);
  const leftEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const city = useRef<HTMLElement>(null);
  const shown = useRef(-1);
  const n = Math.max(1, s.years);
  const r = s.rate / 100;

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.16, 0.7);
    const k = Math.round(y * n);
    const f = Math.pow(1 + r, y * n);
    el.style.setProperty("--y", y.toFixed(4));
    el.style.setProperty("--sc", Math.sqrt(1 / f).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.72, 0.86).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.72, 0.8)), rise(p, 0.8, 0.9)]);
    if (k !== shown.current) {
      shown.current = k;
      const fk = Math.pow(1 + r, k);
      if (yrEl.current) yrEl.current.textContent = k === 0 ? "Today" : `Year ${k}`;
      if (costEl.current) costEl.current.textContent = inr(s.amount * fk);
      if (leftEl.current) leftEl.current.textContent = pct(1 / fk);
    }
  }, on && motion);
  useQuiet([desk, city], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  const endScale = Math.sqrt(1 / res.factor);

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the shrinking note ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="in3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": 1, "--sc": endScale.toFixed(4), "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.space}>
              <span className={styles.ghost}><b>{short(s.amount)}</b></span>
              <span className={styles.bill}>
                <span className={styles.face}><i /><b>₹</b><em>{short(s.amount)}</em></span>
                <span className={styles.edge} />
              </span>
            </div>
            <p className={styles.tag}><b>{pct(1 / res.factor)}</b> of its buying power left after {yrs(s.years)}</p>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Inflation calculator</p>
              <h1 id="in3-title"><span>Same note.</span><span className={shell.fx}>Smaller every year.</span></h1>
              <p className={shell.lede}>Prices rise a little each year, so a rupee buys a little less. See what today&apos;s costs grow to, and what future money is really worth.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Work it out</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to watch it shrink</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}><span ref={yrEl}>Today</span> · {s.rate}% a year</p>
              <p className={shell.count}><span ref={costEl}>{inr(s.amount)}</span></p>
              <p className={shell.lede}>buys what {inr(s.amount)} buys today. Your note is down to <b ref={leftEl}>100%</b>.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{s.mode === "cost" ? `${inr(s.amount)} today costs` : `${inr(s.amount)} then is worth`}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(s.mode === "cost" ? res.future : res.today)}</p>
              <p className={shell.lede}>{s.mode === "cost" ? `in ${yrs(s.years)}, at ${s.rate}% inflation.` : `in today's money, received ${yrs(s.years)} from now.`}</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the numbers <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="in3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your numbers</p>
          <h2 id="in3-desk-h">Today&apos;s rupee, tomorrow&apos;s price.</h2>
        </div>
        <div className={shell.split}>
          <Controls inf={inf} />
          <Result inf={inf} />
        </div>
      </section>

      {res.valid && (
        <section ref={city} className={shell.sec} aria-labelledby="in3-city-h">
          <div className={shell.head}>
            <p className={shell.kicker}>Year by year</p>
            <h2 id="in3-city-h">{s.mode === "cost" ? "The price climbs." : "The value sinks."}</h2>
            <p className={shell.lede}>{s.mode === "cost" ? `Each bar is what ${inr(s.amount)} of today's spending costs that year. The top is what inflation added.` : `Each bar is what ${inr(s.amount)} received that year is worth in today's money.`}</p>
          </div>
          <City3D
            top={Math.max(...res.rows.map((x) => (s.mode === "cost" ? x.cost : s.amount)))}
            label={`${s.mode === "cost" ? "Price" : "Value"} for each of ${res.rows.length} years`}
            hint="Tap a year to read it."
            axisY={s.mode === "cost" ? "↑ price" : "↑ worth today"}
            axisX={`${yrs(s.years)} →`}
            rows={res.rows.map((x) => ({
              key: x.year,
              label: s.mode === "cost"
                ? <>Year {x.year}: costs <b>{inr(x.cost)}</b>, {inr(x.cost - s.amount)} more than today</>
                : <>Year {x.year}: worth <b>{inr(x.worth)}</b> today, {pct(x.worth / s.amount)} of its face value</>,
              bars: [s.mode === "cost"
                ? { parts: [s.amount, x.cost - s.amount], colors: ["var(--in-base)", "var(--in-rise)"] }
                : { parts: [x.worth], colors: ["var(--in-rise)"] }],
            }))}
          />
        </section>
      )}

      <section className={shell.sec} aria-labelledby="in3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="in3-notes-h">Beat it, don&apos;t just match it.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>An estimate at a steady rate. Real inflation changes from year to year.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ inf }: { inf: I }) {
  const { s, set, setMode } = inf;
  const cost = s.mode === "cost";
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <span className={shell.lab} id="in3-mode">I want to know</span>
        <div className={shell.seg} role="group" aria-labelledby="in3-mode" data-right={!cost || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={cost} onClick={() => setMode("cost")}>Future cost<small>of today&apos;s price</small></button>
          <button type="button" aria-pressed={!cost} onClick={() => setMode("worth")}>Today&apos;s value<small>of future money</small></button>
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="in3-amt">{cost ? "What it costs today" : "Amount in the future"}</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="in3-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amount}
            onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
        </div>
        <div className={shell.chips}>
          {AMOUNT_PRESETS.map((a) => <button key={a} type="button" aria-pressed={s.amount === a} onClick={() => set({ amount: a })}>{short(a)}</button>)}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="in3-rate">Inflation <span className={shell.hint}>{s.rate}% a year</span></label>
        <input id="in3-rate" className={shell.range} type="range" min={0} max={15} step={0.5} value={Math.min(15, s.rate)}
          style={vars({ "--t": Math.min(15, s.rate) / 15 })} onChange={(e) => set({ rate: +e.target.value })} />
        <div className={shell.chips}>
          {RATE_PRESETS.map((p) => <button key={p.rate} type="button" aria-pressed={s.rate === p.rate} onClick={() => set({ rate: p.rate })}>{p.label} · {p.hint}</button>)}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="in3-yrs">Years from now</label>
        <span className={shell.unit}>
          <input id="in3-yrs" type="number" inputMode="numeric" min={1} max={60} value={s.years}
            onChange={(e) => set({ years: Math.max(0, Math.min(60, Math.round(+e.target.value || 0))) })} />
          <span aria-hidden>years</span>
        </span>
        <div className={shell.chips}>
          {YEAR_PRESETS.map((y) => <button key={y} type="button" aria-pressed={s.years === y} onClick={() => set({ years: y })}>{yrs(y)}</button>)}
        </div>
      </div>
      <ResetButton onReset={inf.reset} dirty={inf.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ inf }: { inf: I }) {
  const { s, res, head } = inf;
  if (!res.valid) return <section className={`${shell.panel} ${shell.sticky}`}><p className={shell.sub}>Enter an amount and the years to see the effect of inflation.</p></section>;
  const cost = s.mode === "cost";
  const left = 1 / res.factor;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>{head.k}</p>
        <p className={`${shell.big} ${shell.fx}`}>{inr(head.v)}</p>
        <p className={shell.sub}>{head.line}, at {s.rate}% a year.</p>
      </div>
      <div className={styles.meter} role="img" aria-label={`${pct(left)} of buying power left`}>
        <i style={vars({ "--w": left.toFixed(4) })} />
      </div>
      <p className={shell.under} style={{ marginTop: 8 }}>{pct(left)} of its buying power left after {yrs(s.years)}.</p>
      <dl className={shell.stats}>
        {cost ? (
          <>
            <div><dt>Today</dt><dd>{inr(s.amount)}</dd></div>
            <div><dt>In {yrs(s.years)}</dt><dd>{inr(res.future)}</dd></div>
            <div><dt>Extra you&apos;ll pay</dt><dd data-neg>{inr(res.change)}</dd></div>
            <div><dt>Price rise</dt><dd>{pct(res.factor - 1)}</dd></div>
          </>
        ) : (
          <>
            <div><dt>Face value</dt><dd>{inr(s.amount)}</dd></div>
            <div><dt>In today&apos;s money</dt><dd>{inr(res.today)}</dd></div>
            <div><dt>Lost to inflation</dt><dd data-neg>{inr(res.change)}</dd></div>
            <div><dt>Buying power lost</dt><dd>{pct(res.lostPct)}</dd></div>
          </>
        )}
        <div data-wide><dt>Prices double every</dt><dd>{res.doubling ? `${res.doubling.toFixed(1)} years` : "never, at 0%"}</dd></div>
      </dl>
    </section>
  );
}
