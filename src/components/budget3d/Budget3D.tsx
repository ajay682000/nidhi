"use client";

import { useRef } from "react";
import { GOAL_PRESETS, INCOME_PRESETS, pct, useBudget, versus, yrs } from "@/components/budget/useBudget";
import City3D from "@/components/three/City3D";
import { fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import ResetButton from "@/components/theme/ResetButton";
import { EMERGENCY_MONTHS, NEEDS, RULES, WANTS, type ItemKey } from "@/lib/budget";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./budget3d.module.css";

const NOTES = [
  { t: "A guide, not a law", d: "In a city with high rent, needs can pass 50%. Pick the split you can keep to." },
  { t: "Pay yourself first", d: "Move your savings out on salary day, with an auto-debit to an RD or SIP, and spend what is left." },
  { t: "Safety net first", d: `Keep about ${EMERGENCY_MONTHS} months of needs where you can reach it quickly, like a savings account or a liquid fund.` },
  { t: "Clear costly debt", d: "Credit card dues often cost over 36% a year, far more than savings earn. Clear them before you invest." },
];

type B = ReturnType<typeof useBudget>;

/**
 * Budget & savings for the 3D theme: its own UI. Three glass jars (needs, wants, savings) fill
 * one after another as you scroll, each with a line at its target. Then each year's savings
 * stand as a bar in a small city. Maths and saved inputs come from useBudget.
 */
export default function Budget3D() {
  const theme = useTheme();
  const motion = useMotion();
  const bud = useBudget();
  const { s, res, over, head } = bud;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const nameEl = useRef<HTMLSpanElement>(null);
  const amtEl = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const city = useRef<HTMLElement>(null);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.16, 0.72) * 3; // one unit per jar
    [0, 1, 2].forEach((i) => el.style.setProperty(`--f${i}`, rise(y, i, i + 1).toFixed(4)));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.74, 0.82)), rise(p, 0.82, 0.92)]);
    const b = res.buckets[Math.min(2, Math.floor(y))];
    if (nameEl.current) nameEl.current.textContent = b.label;
    if (amtEl.current) amtEl.current.textContent = inr(Math.max(0, b.amount) * Math.min(1, y - Math.min(2, Math.floor(y))));
  }, on && motion);
  useQuiet([desk, city], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  const top = Math.max(0.01, ...res.buckets.map((b) => Math.max(b.share, b.targetShare)));

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the three jars ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="bg3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--f0": 1, "--f1": 1, "--f2": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.shelf}>
              {res.buckets.map((b, i) => (
                <div key={b.id} className={styles.jar} data-k={b.id}
                  style={vars({ "--f": `var(--f${i})`, "--lv": (Math.max(0, b.share) / top).toFixed(4), "--tg": (b.targetShare / top).toFixed(4) })}>
                  <span className={styles.lid} />
                  <span className={styles.glass}><i /><em /></span>
                  <p><b>{pct(b.share)}</b>{b.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Budget &amp; savings calculator</p>
              <h1 id="bg3-title"><span>One salary.</span><span className={shell.fx}>Three jars.</span></h1>
              <p className={shell.lede}>Needs, wants and savings. See how full each one gets every month, and what the last one grows to.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Plan my month</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to fill the jars</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}><span ref={nameEl}>Needs</span> · a month</p>
              <p className={shell.count}><span ref={amtEl}>{inr(res.needs)}</span></p>
              <p className={shell.lede}>out of {inr(s.income)}. The dashed line on each jar is its share in a {s.rule} split.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{head.k}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(head.v)}</p>
              <p className={shell.lede}>{res.valid ? head.line : "Enter your monthly income to see your budget."}</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the numbers <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="bg3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your numbers</p>
          <h2 id="bg3-desk-h">Give every rupee a jar.</h2>
        </div>
        <div className={shell.split}>
          <Controls bud={bud} />
          <Result bud={bud} />
        </div>
      </section>

      {res.valid && !over && res.value > 0 && (
        <section ref={city} className={shell.sec} aria-labelledby="bg3-city-h">
          <div className={shell.head}>
            <p className={shell.kicker}>Year by year</p>
            <h2 id="bg3-city-h">The savings jar grows.</h2>
            <p>{inr(s.saved)} to start, plus {inr(res.save)} at the end of each month, at {s.ret}% a year. The top of each bar is growth.</p>
          </div>
          <City3D
            top={res.value}
            label={`Savings for each of ${res.rows.length} years`}
            hint="Tap a year to read it."
            axisY="↑ savings"
            axisX={`${yrs(s.years)} →`}
            rows={res.rows.map((r) => ({
              key: r.year,
              label: <>Year {r.year}: <b>{inr(r.value)}</b>, of which {inr(r.growth)} is growth</>,
              bars: [{ parts: [r.put, r.growth], colors: ["var(--bg-save)", "var(--bg-wants)"] }],
            }))}
          />
        </section>
      )}

      <section className={shell.sec} aria-labelledby="bg3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="bg3-notes-h">Small habits, full jars.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>An estimate. Income, spending and return stay the same throughout, and tax on the return isn&apos;t counted.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Money({ id, value, step, on }: { id: string; value: number; step: number; on: (v: number) => void }) {
  return (
    <div className={shell.money}>
      <span aria-hidden>₹</span>
      <input id={id} type="number" inputMode="numeric" min={0} step={step} value={value}
        onChange={(e) => on(Math.max(0, +e.target.value || 0))} />
    </div>
  );
}

function Controls({ bud }: { bud: B }) {
  const { s, set, res } = bud;
  const group = (title: string, total: number, list: readonly { k: ItemKey; label: string }[]) => (
    <fieldset className={styles.group}>
      <legend className={shell.lab}>{title} <span className={shell.hint}>{inr(total)} a month</span></legend>
      <div className={styles.items}>
        {list.map((x) => (
          <div key={x.k}>
            <label htmlFor={`bg3-${x.k}`}>{x.label}</label>
            <Money id={`bg3-${x.k}`} value={s[x.k]} step={500} on={(v) => set({ [x.k]: v })} />
          </div>
        ))}
      </div>
    </fieldset>
  );
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="bg3-income">Monthly income <span className={shell.hint}>take-home, from every source</span></label>
        <Money id="bg3-income" value={s.income} step={1000} on={(income) => set({ income })} />
        <div className={shell.chips}>
          {INCOME_PRESETS.map((a) => <button key={a} type="button" aria-pressed={s.income === a} onClick={() => set({ income: a })}>{short(a)}</button>)}
        </div>
      </div>

      {group("Needs", res.needs, NEEDS)}
      {group("Wants", res.wants, WANTS)}
      <p className={shell.under}>Enter monthly amounts, and a twelfth of anything you pay once a year. Leave out SIPs, RDs and other investments: they count as savings.</p>

      <div className={shell.field}>
        <span className={shell.lab} id="bg3-rule">Target split <span className={shell.hint}>needs / wants / savings</span></span>
        <div className={shell.chips} role="group" aria-labelledby="bg3-rule">
          {RULES.map((r) => <button key={r.id} type="button" aria-pressed={s.rule === r.id} onClick={() => set({ rule: r.id })}>{r.id} · {r.hint}</button>)}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="bg3-saved">Already saved</label>
        <Money id="bg3-saved" value={s.saved} step={5000} on={(saved) => set({ saved })} />
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="bg3-goal">Savings goal</label>
        <Money id="bg3-goal" value={s.goal} step={50000} on={(goal) => set({ goal })} />
        <div className={shell.chips}>
          {GOAL_PRESETS.map((a) => <button key={a} type="button" aria-pressed={s.goal === a} onClick={() => set({ goal: a })}>{short(a)}</button>)}
        </div>
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="bg3-ret">Return on savings <span className={shell.hint}>{s.ret}% a year</span></label>
        <input id="bg3-ret" className={shell.range} type="range" min={0} max={15} step={0.5} value={Math.min(15, s.ret)}
          style={vars({ "--t": Math.min(15, s.ret) / 15 })} onChange={(e) => set({ ret: +e.target.value })} />
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="bg3-yrs">Look ahead <span className={shell.hint}>{yrs(s.years)}</span></label>
        <input id="bg3-yrs" className={shell.range} type="range" min={1} max={40} step={1} value={s.years}
          style={vars({ "--t": (s.years - 1) / 39 })} onChange={(e) => set({ years: +e.target.value })} />
      </div>
      <ResetButton onReset={bud.reset} dirty={bud.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ bud }: { bud: B }) {
  const { s, res, over, head, emergencyText, goalText, coveredText } = bud;
  if (!res.valid) return <section className={`${shell.panel} ${shell.sticky}`}><p className={shell.sub}>Enter your monthly income to see your budget.</p></section>;
  const top = Math.max(0.01, ...res.buckets.map((b) => Math.max(b.share, b.targetShare)));
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>{head.k}</p>
        <p className={`${shell.big} ${over ? styles.over : shell.fx}`}>{inr(head.v)}</p>
        <p className={shell.sub}>{head.line}</p>
      </div>
      <ul className={styles.buckets}>
        {res.buckets.map((b) => (
          <li key={b.id} data-k={b.id}>
            <div><b>{b.label}</b><span>{b.amount < 0 ? "−" : ""}{inr(Math.abs(b.amount))} · {pct(b.share)}</span></div>
            <span className={styles.track} aria-hidden>
              <i style={vars({ "--w": (Math.max(0, b.share) / top).toFixed(4) })} />
              <em style={vars({ "--w": (b.targetShare / top).toFixed(4) })} />
            </span>
            <p>Target {pct(b.targetShare)}, {inr(b.target)}: <span data-ok={b.ok}>{versus(b)}</span></p>
          </li>
        ))}
      </ul>
      <dl className={shell.stats}>
        {!over && (
          <>
            <div><dt>Saved in a year</dt><dd>{inr(res.save * 12)}</dd></div>
            <div><dt>Savings after {yrs(s.years)}</dt><dd>{inr(res.value)}</dd></div>
          </>
        )}
        <div><dt>Emergency fund of {inr(res.emergency)}</dt><dd>{res.needs > 0 ? emergencyText : "–"}</dd><dt>{coveredText}</dt></div>
        <div><dt>Goal of {inr(s.goal)}</dt><dd>{goalText}</dd></div>
      </dl>
    </section>
  );
}
