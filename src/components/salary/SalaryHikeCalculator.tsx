"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./salary.module.css";
import { inr, short } from "@/lib/ppf";
import { HIKE_DEFAULTS, calcHike, type HikeInputs, type HikeMode, type Period } from "@/lib/salary";

const KEY = "salary-hike-v1";
const PCTS = [5, 8, 10, 15, 20, 30];

const signed = (n: number, digits = 2) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(digits) + "%";
const signedInr = (n: number) => (n < 0 ? "−" : "+") + inr(Math.abs(n));

export default function SalaryHikeCalculator() {
  const [s, setS] = useState<HikeInputs>(HIKE_DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...HIKE_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<HikeInputs>) => setS((p) => ({ ...p, ...patch }));
  const res = useMemo(() => calcHike(s), [s]);
  const per = s.period === "y" ? "a year" : "a month";

  // keep the other mode's field in step so switching shows the same scenario
  const switchMode = (mode: HikeMode) => {
    if (mode === s.mode) return;
    if (mode === "amt") set({ mode, next: Math.round(res.next) });
    else set({ mode, pct: Math.round(res.pct * 100) / 100 });
  };
  const switchPeriod = (period: Period) => {
    if (period === s.period) return;
    const f = period === "m" ? 1 / 12 : 12;
    set({ period, cur: Math.round(s.cur * f), next: Math.round(s.next * f) });
  };

  const top = Math.max(res.cur, res.next) || 1;
  const down = res.inc < 0;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Salary hike <span>calculator</span></h1>
          <p>Know your hike percentage and want the new salary, or got an offer and want to know the hike? Work it out either way.</p>
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.tabs} role="tablist" aria-label="What do you know?">
          <button type="button" role="tab" aria-selected={s.mode === "pct"} onClick={() => switchMode("pct")}>
            <b>I know the hike %</b><span>Find my new salary</span>
          </button>
          <button type="button" role="tab" aria-selected={s.mode === "amt"} onClick={() => switchMode("amt")}>
            <b>I know the new salary</b><span>Find my hike %</span>
          </button>
        </div>
      </div>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <span className={styles.lab}>Salary entered as</span>
            <div className={styles.seg} role="group" aria-label="Salary period">
              <button type="button" aria-pressed={s.period === "y"} onClick={() => switchPeriod("y")}>Yearly (CTC)</button>
              <button type="button" aria-pressed={s.period === "m"} onClick={() => switchPeriod("m")}>Monthly</button>
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="sh-cur">Current salary <span className={styles.hint}>{per}</span></label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="sh-cur" type="number" inputMode="numeric" min={0} step={1000} value={s.cur}
                onChange={(e) => set({ cur: Math.max(0, +e.target.value || 0) })} />
            </div>
            <p className={styles.under}>{s.cur > 0 ? short(s.cur) + " " + per : " "}</p>
          </div>

          {s.mode === "pct" ? (
            <div>
              <label className={styles.lab} htmlFor="sh-pct">Hike <span className={styles.hint}>%</span></label>
              <div className={styles.inrow}>
                <input type="range" min={0} max={100} step={0.5} aria-label="Hike percentage slider" value={Math.min(100, Math.max(0, s.pct))}
                  onChange={(e) => set({ pct: +e.target.value })} />
                <div className={styles.unit}>
                  <input id="sh-pct" type="number" inputMode="decimal" min={-100} max={1000} step={0.5} value={s.pct}
                    onChange={(e) => set({ pct: Math.max(-100, Math.min(1000, +e.target.value || 0)) })} />
                  <span>%</span>
                </div>
              </div>
              <div className={styles.chips}>
                {PCTS.map((p) => (
                  <button key={p} type="button" aria-pressed={s.pct === p} onClick={() => set({ pct: p })}>{p}%</button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label className={styles.lab} htmlFor="sh-next">New salary <span className={styles.hint}>{per}</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="sh-next" type="number" inputMode="numeric" min={0} step={1000} value={s.next}
                  onChange={(e) => set({ next: Math.max(0, +e.target.value || 0) })} />
              </div>
              <p className={styles.under}>{s.next > 0 ? short(s.next) + " " + per : " "}</p>
            </div>
          )}

          <div>
            <label className={styles.lab} htmlFor="sh-inf">Inflation <span className={styles.hint}>% a year, to see your real hike</span></label>
            <div className={styles.unit} style={{ width: 120 }}>
              <input id="sh-inf" type="number" inputMode="decimal" min={0} max={30} step={0.5} value={s.inflation}
                onChange={(e) => set({ inflation: Math.max(0, Math.min(30, +e.target.value || 0)) })} />
              <span>%</span>
            </div>
          </div>
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter your current salary to see the result.</p>
          ) : (
            <>
              <p className={styles.k}>{s.mode === "pct" ? "Your new salary" : "Your hike"}</p>
              <div className={styles.big}>
                {s.mode === "pct" ? inr(res.next) : signed(res.pct)}
              </div>
              <p className={styles.sub}>
                {s.mode === "pct"
                  ? <>{down ? "Down" : "Up"} {inr(Math.abs(res.inc))} {per} from {inr(res.cur)}</>
                  : <>{signedInr(res.inc)} {per}, from {inr(res.cur)} to {inr(res.next)}</>}
              </p>

              <div className={styles.flow}>
                <div>
                  <span className={styles.k}>Now</span>
                  <b>{short(res.cur)}</b>
                </div>
                <div className={`${styles.arrow} ${down ? styles.down : ""}`} aria-hidden="true">
                  <span>{signed(res.pct, 1)}</span>
                </div>
                <div>
                  <span className={styles.k}>After hike</span>
                  <b className={styles.hot}>{short(res.next)}</b>
                </div>
              </div>

              <div className={styles.compare} role="img" aria-label={`Current ${inr(res.cur)}, new ${inr(res.next)}`}>
                <div><span>Now</span><i style={{ width: (res.cur / top) * 100 + "%" }} /></div>
                <div><span>New</span><i className={styles.hotBar} style={{ width: (res.next / top) * 100 + "%" }} /></div>
              </div>

              <dl className={styles.grid}>
                <div><dt>New yearly</dt><dd>{inr(res.yearlyNext)}</dd></div>
                <div><dt>New monthly</dt><dd>{inr(res.yearlyNext / 12)}</dd></div>
                <div><dt>Extra a year</dt><dd>{signedInr(res.yearlyNext - res.yearlyCur)}</dd></div>
                <div><dt>Extra a month</dt><dd>{signedInr((res.yearlyNext - res.yearlyCur) / 12)}</dd></div>
                <div><dt>Real hike after {s.inflation}% inflation</dt><dd className={res.realPct < 0 ? styles.neg : ""}>{signed(res.realPct)}</dd></div>
              </dl>
              {res.realPct < 0 && (
                <p className={styles.alert}>This hike is below inflation, so your buying power goes down. You&apos;d need at least {s.inflation}% just to stay even.</p>
              )}
            </>
          )}
        </section>
      </div>

      {res.valid && res.pct > -100 && (
        <section className={`${styles.wrap} ${styles.tbl}`}>
          <h2>If you get {signed(res.pct, 1).replace("+", "")} every year</h2>
          <div className={styles.scroll}>
            <table>
              <thead><tr><th>After</th><th>Yearly</th><th>Monthly</th><th>vs today</th></tr></thead>
              <tbody>
                <tr><td>Today</td><td>{inr(res.yearlyCur)}</td><td>{inr(res.yearlyCur / 12)}</td><td>–</td></tr>
                {res.projection.map((p) => (
                  <tr key={p.year}>
                    <td>{p.year} {p.year === 1 ? "year" : "years"}</td>
                    <td>{inr(p.salary)}</td>
                    <td>{inr(p.monthly)}</td>
                    <td>{(p.salary / res.yearlyCur).toFixed(2)}×</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Hike % = (new − current) ÷ current × 100.</b> A raise from ₹10 L to ₹12 L is a 20% hike.</li>
          <li><b>Compare like with like.</b> Use CTC against CTC, or in-hand against in-hand. A CTC hike doesn&apos;t raise your in-hand pay by the same %, because PF, tax and variable pay change too.</li>
          <li><b>Fixed vs variable:</b> if part of the new offer is a bonus or variable pay, the guaranteed hike may be smaller than it looks.</li>
          <li><b>Real hike</b> takes inflation off the top. A 6% raise with 5% inflation means you can buy about 1% more than before.</li>
        </ul>
      </section>
    </div>
  );
}
