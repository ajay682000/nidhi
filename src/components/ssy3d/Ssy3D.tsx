"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { PRESETS, useSsy } from "@/components/ssy/useSsy";
import { clamp, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import { DEPOSIT_YEARS, SSY_MAX, SSY_MIN, SSY_RATE, TERM_YEARS, type SsyFreq } from "@/lib/ssy";
import shell from "@/components/three/shell3d.module.css";
import styles from "./ssy3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "Who can open", d: "A parent or guardian, for a girl under 10. One account per girl, and up to two daughters per family (three with twins or triplets)." },
  { t: "Deposits", d: "₹250 to ₹1.5 lakh each financial year, for 15 years from opening. Miss the ₹250 minimum and the account is marked inactive until you pay ₹50 a year as a penalty." },
  { t: "Deposit by the 5th", d: "Interest is worked out on the lowest balance between the 5th and the end of each month. A yearly deposit made by 5 April earns interest for the whole year." },
  { t: "Interest is 8.2%", d: "For October–December 2026, the same since early 2024. The government reviews it every quarter, so long projections are estimates." },
  { t: "Withdrawals", d: "Once she turns 18 or passes Class 10, up to 50% of the previous year's balance can be taken for higher education. The account can also close at 18 for her marriage." },
  { t: "Maturity", d: "21 years from opening. The money is paid to her." },
];
const ROAD = 190; // px of road per year

type Ssy = ReturnType<typeof useSsy>;

/**
 * Sukanya Samriddhi calculator for the 3D theme: its own UI. The account grows like a
 * tree, a ring a year: scroll and 21 rings stack up, coral while you deposit and mint
 * while it just grows. Her age is a row of birthday candles on a cake you light, and a
 * road runs through her 21 years with signposts at every milestone.
 * The maths and saved inputs come from useSsy, the same as every other theme.
 */
export default function Ssy3D() {
  const theme = useTheme();
  const motion = useMotion();
  const ssy = useSsy();
  const { s, res, fy } = ssy;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const ageEl = useRef<HTMLSpanElement>(null);
  const balEl = useRef<HTMLSpanElement>(null);
  const plan = useRef<HTMLElement>(null);
  const road = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = 2 + rise(p, 0.12, 0.72) * (TERM_YEARS - 2); // two rings are down before you scroll
    el.style.setProperty("--y", y.toFixed(3));
    el.style.setProperty("--done", rise(p, 0.74, 0.88).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.72, 0.8)), rise(p, 0.82, 0.92)]);
    const k = clamp(Math.floor(y), 1, TERM_YEARS);
    if (k !== shown.current) {
      shown.current = k;
      const r = res.rows[k - 1];
      if (yrEl.current) yrEl.current.textContent = String(k);
      if (ageEl.current) ageEl.current.textContent = String(r.age);
      if (balEl.current) balEl.current.textContent = short(r.balance);
    }
  }, on && motion);
  useQuiet([plan, road], on);

  const toPlan = () => plan.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the rings stack up ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="y3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": TERM_YEARS, "--done": 1 })}>
          <div className={styles.ringsWrap} aria-hidden>
            <Rings ssy={ssy} />
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Sukanya Samriddhi · {s.rate}% · tax-free</p>
              <h1 id="y3-title"><span>Plant it now.</span><span className={shell.fx}>It grows till she&apos;s 21.</span></h1>
              <p className={shell.lede}>Deposit for 15 years, and the account keeps growing until 21 years from opening. Deposits, interest and maturity are all tax-free.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toPlan}>Plan for her</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to grow it</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>A ring a year</p>
              <p className={shell.count}>Year <span ref={yrEl}>1</span> <small className={styles.of}>she&apos;s <span ref={ageEl}>{s.age + 1}</span></small></p>
              <p className={shell.lede}>The account holds <b ref={balEl}>₹0</b>. <span className={styles.dotC} /> Coral rings are years you deposit; <span className={styles.dotM} /> mint rings just grow.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>When she&apos;s {s.age + TERM_YEARS}, in FY {fy(TERM_YEARS)}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.maturity)}</p>
              <p className={shell.lede}>{inr(res.deposited)} of deposits grows {res.deposited ? (res.maturity / res.deposited).toFixed(1) : 0}× with {inr(res.interest)} of interest. All of it tax-free.</p>
              <button type="button" className={shell.secondary} onClick={toPlan}>Change the plan <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- plan: controls, candles and the result ---------- */}
      <section ref={plan} className={shell.sec} aria-labelledby="y3-plan-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Her plan</p>
          <h2 id="y3-plan-h">Light her candles.</h2>
        </div>
        <div className={shell.split}>
          <Controls ssy={ssy} />
          <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
            <div aria-live="polite">
              <p className={shell.k}>At maturity, when she&apos;s {s.age + TERM_YEARS}</p>
              <p className={`${shell.big} ${shell.fx}`}>{inr(res.maturity)}</p>
              <p className={shell.sub}>in FY {fy(TERM_YEARS)} · {res.deposited > 0 ? `${(res.maturity / res.deposited).toFixed(1)}× what you put in` : "add a deposit to start"}</p>
            </div>
            <Jar ssy={ssy} />
            <dl className={shell.stats}>
              <div><dt>You deposit</dt><dd>{inr(res.deposited)}</dd></div>
              <div><dt>Interest earned</dt><dd data-pos>{inr(res.interest)}</dd></div>
              <div data-wide><dt>Each year, for {DEPOSIT_YEARS} years</dt><dd>{inr(res.yearly)}</dd></div>
            </dl>
            <ul className={styles.perks}>
              <li><b>Tax-free:</b> deposits, interest and maturity (EEE)</li>
              <li><b>80C deduction</b> on deposits, in the old tax regime</li>
              <li><b>Government-backed</b>, with the rate reviewed every quarter</li>
            </ul>
          </section>
        </div>
      </section>

      <Road ssy={ssy} on={on} motion={motion} sectionRef={road} />

      <section className={shell.sec} aria-labelledby="y3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="y3-notes-h">The rules, simply.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate. Check the latest rate at a post office or your bank.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

/** 21 rings, one a year, sized by the balance: coral while depositing, mint after. */
function Rings({ ssy }: { ssy: Ssy }) {
  const { res } = ssy;
  const top = res.maturity || 1;
  return (
    <div className={styles.rings}>
      <span className={styles.soil} />
      {res.rows.map((r, k) => (
        <span key={r.year} className={styles.ring} data-grow={r.year > DEPOSIT_YEARS || undefined}
          style={vars({ "--k": k, "--w": (0.34 + Math.sqrt(r.balance / top) * 0.66).toFixed(3) })}>
          <i /><i /><i />
        </span>
      ))}
      <span className={styles.crown}><b>{short(res.maturity)}</b></span>
    </div>
  );
}

function Controls({ ssy }: { ssy: Ssy }) {
  const { s, set, res, setFreq } = ssy;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <span className={shell.lab} id="y3-freq">I&apos;ll deposit</span>
        <div className={shell.seg} role="group" aria-labelledby="y3-freq" data-right={s.freq === "monthly" || undefined}>
          <span aria-hidden />
          {(["yearly", "monthly"] as SsyFreq[]).map((f) => (
            <button key={f} type="button" aria-pressed={s.freq === f} onClick={() => setFreq(f)}>{f === "yearly" ? "Once a year" : "Every month"}</button>
          ))}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="y3-amt">Amount {s.freq === "yearly" ? "a year" : "a month"}</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="y3-amt" type="number" inputMode="numeric" min={0} step={s.freq === "yearly" ? 1000 : 100} value={s.amount}
            onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
        </div>
        <div className={shell.chips}>
          {PRESETS[s.freq].map((v) => <button key={v} type="button" aria-pressed={s.amount === v} onClick={() => set({ amount: v })}>{short(v)}</button>)}
        </div>
        {res.capped && <p className={shell.warn}>The limit is {inr(SSY_MAX)} a year, so only that much is counted.</p>}
        {res.belowMin && <p className={shell.warn}>The minimum is {inr(SSY_MIN)} a year.</p>}
      </div>

      <Cake age={s.age} setAge={(a) => set({ age: a })} />

      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="y3-year">First year</label>
          <select id="y3-year" className={shell.date} value={s.startYear} onChange={(e) => set({ startYear: +e.target.value })}>
            {Array.from({ length: 16 }, (_, i) => 2016 + i).map((y) => <option key={y} value={y}>FY {y}-{String((y + 1) % 100).padStart(2, "0")}</option>)}
          </select>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="y3-rate">Interest</label>
          <span className={shell.unit}>
            <input id="y3-rate" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rate}
              onChange={(e) => set({ rate: Math.max(0, Math.min(15, +e.target.value || 0)) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
      </div>
      {s.rate !== SSY_RATE && <button type="button" className={styles.reset} onClick={() => set({ rate: SSY_RATE })}>Use the current rate ({SSY_RATE}%)</button>}
      <ResetButton onReset={ssy.reset} dirty={ssy.dirty} className={shell.reset} />
    </form>
  );
}

/** Her age when the account opens, as candles on a cake. Tap a number to light that many. */
function Cake({ age, setAge }: { age: number; setAge: (a: number) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? 10 : d != null ? clamp(age + d, 0, 10) : null;
    if (to == null) return;
    e.preventDefault();
    setAge(to);
    refs.current[to]?.focus();
  };
  return (
    <div className={shell.field}>
      <span className={shell.lab} id="y3-age">Her age when the account opens <b className={styles.ageVal}>{age === 0 ? "under 1" : `${age} ${age === 1 ? "year" : "years"}`}</b></span>
      <div className={styles.cakeStage} aria-hidden>
        <div className={styles.cake}>
          <span className={styles.plate} />
          <span className={styles.body} />
          <span className={styles.icing} />
          {age === 0
            ? <span className={styles.bow} style={vars({ "--x": 0, "--z": 0 })} />
            : Array.from({ length: age }, (_, k) => {
              const a = (k / age) * Math.PI * 2 + 0.4;
              const r = age === 1 ? 0 : 34;
              return <span key={k} className={styles.candle} style={vars({ "--x": (Math.cos(a) * r).toFixed(1), "--z": (Math.sin(a) * r * 0.9).toFixed(1), "--d": k })}><i /></span>;
            })}
        </div>
      </div>
      <div className={styles.ages} role="radiogroup" aria-labelledby="y3-age" onKeyDown={key}>
        {Array.from({ length: 11 }, (_, a) => (
          <button key={a} ref={(el) => { refs.current[a] = el; }} type="button" role="radio" aria-checked={a === age} tabIndex={a === age ? 0 : -1}
            aria-label={a === 0 ? "Under 1" : `${a} ${a === 1 ? "year" : "years"}`} onClick={() => setAge(a)}>{a}</button>
        ))}
      </div>
      <p className={shell.under}>She has to be under 10 to open an account. The earlier you start, the longer it grows before she needs it.</p>
    </div>
  );
}

/** A glass jar: coral deposits at the bottom, mint interest above. */
function Jar({ ssy }: { ssy: Ssy }) {
  const { res } = ssy;
  const dep = res.maturity ? res.deposited / res.maturity : 1;
  return (
    <div className={styles.jarRow} aria-hidden>
      <div className={styles.jar}>
        <span className={styles.lid} />
        <span className={styles.fillD} style={vars({ "--h": (dep * 100).toFixed(2) })} />
        <span className={styles.fillI} style={vars({ "--b": (dep * 100).toFixed(2), "--h": ((1 - dep) * 100).toFixed(2) })} />
        <span className={styles.shine} />
      </div>
      <ul className={styles.jarKey}>
        <li><i data-c="i" /> Interest <b>{Math.round((1 - dep) * 100)}%</b></li>
        <li><i data-c="d" /> Your deposits <b>{Math.round(dep * 100)}%</b></li>
      </ul>
    </div>
  );
}

/** A road through her 21 years, with a signpost at each milestone. Scroll to drive it. */
function Road({ ssy, on, motion, sectionRef }: { ssy: Ssy; on: boolean; motion: boolean; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { res, steps } = ssy;
  const roadEl = useRef<HTMLDivElement>(null);
  const [yr, setYr] = useState(1);
  const f = useRef(-1);

  useFrame(() => {
    const p = pinProgress(sectionRef.current);
    const target = rise(p, 0.04, 0.94) * (TERM_YEARS - 1);
    f.current = f.current < 0 ? target : f.current + (target - f.current) * 0.12;
    roadEl.current?.style.setProperty("--f", f.current.toFixed(4));
    const k = Math.round(f.current) + 1;
    if (k !== yr) setYr(k);
  }, on && motion);

  const go = (year: number) => {
    const sec = sectionRef.current;
    if (!sec || !motion) { setYr(year); return; }
    const top = window.scrollY + sec.getBoundingClientRect().top;
    const p = 0.04 + ((year - 1) / (TERM_YEARS - 1)) * 0.9;
    window.scrollTo({ top: top + p * (sec.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  const r = res.rows[clamp(yr, 1, TERM_YEARS) - 1];
  const here = steps.find((x) => x.year === yr);

  return (
    <>
      <section ref={sectionRef} className={styles.roadSec} aria-labelledby="y3-road-h">
        <div className={styles.roadPin}>
          <div className={styles.roadCopy}>
            <p className={shell.kicker}>Her journey</p>
            <h2 id="y3-road-h">Drive through her 21 years.</h2>
            <div className={styles.readout} aria-live="polite">
              <span>Year {r.year} · FY {r.fy} · she&apos;s {r.age}</span>
              <b>{inr(r.balance)}</b>
              <small>{r.deposit ? `${inr(r.deposit)} deposited` : "No deposit, it just grows"} · {inr(r.interest)} interest this year</small>
              {here && <em>{here.tag}: {here.text}</em>}
            </div>
            <div className={styles.miles} role="group" aria-label="Go to a milestone">
              {steps.map((st) => (
                <button key={st.tag} type="button" aria-pressed={yr === st.year} onClick={() => go(st.year)}>
                  <b>{st.tag}</b><span>age {st.age}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.view} aria-hidden>
            <div ref={roadEl} className={styles.road} style={motion ? undefined : vars({ "--f": yr - 1 })}>
              {res.rows.map((row, k) => (
                <span key={row.year} className={styles.tile} data-grow={row.year > DEPOSIT_YEARS || undefined} data-at={row.year === yr || undefined}
                  style={vars({ "--k": k, "--ROAD": ROAD })}>
                  <b>{row.year}</b>
                </span>
              ))}
              {steps.map((st, k) => (
                <span key={st.tag} className={styles.post} data-side={k % 2 ? "l" : "r"} style={vars({ "--k": st.year - 1, "--ROAD": ROAD })}>
                  <i><b>{st.tag}</b><span>age {st.age}</span></i>
                </span>
              ))}
            </div>
            <span className={styles.car}><i /></span>
          </div>
        </div>
      </section>

      <details className={shell.table}>
        <summary>See all 21 years as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Year</th><th>FY</th><th>Age at year end</th><th>Deposit</th><th>Interest</th><th>Balance</th></tr></thead>
            <tbody>
              {res.rows.map((x) => (
                <tr key={x.year}><td>{x.year}</td><td>{x.fy}</td><td>{x.age}</td><td>{x.deposit ? inr(x.deposit) : "—"}</td><td>{inr(x.interest)}</td><td>{inr(x.balance)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
