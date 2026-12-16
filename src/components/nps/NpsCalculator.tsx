"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./nps.module.css";
import { inr, short } from "@/lib/ppf";
import { MAX_LUMP, NPS_DEFAULTS, SMALL_CORPUS, TAX_FREE_PCT, calcNps, type NpsInputs, type Sector } from "@/lib/nps";

const KEY = "nps-calc-v1";
const RETURNS = [8, 10, 12];
const W = 640, H = 220;

export default function NpsCalculator() {
  const [s, setS] = useState<NpsInputs>(NPS_DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...NPS_DEFAULTS, ...v });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<NpsInputs>) => setS((p) => ({ ...p, ...patch }));
  const res = useMemo(() => calcNps(s), [s]);
  const clamp = (v: string, lo: number, hi: number) => Math.max(lo, Math.min(hi, +v || 0));

  const chart = useMemo(() => {
    const rows = res.rows;
    if (!rows.length) return null;
    const top = Math.max(1, rows[rows.length - 1].value);
    const x = (i: number) => (rows.length === 1 ? W : (i / (rows.length - 1)) * W);
    const y = (v: number) => H - (v / top) * (H - 10);
    const line = (k: "value" | "invested") => rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r[k]).toFixed(1)}`).join(" ");
    const area = (k: "value" | "invested") => `${line(k)} L${W},${H} L0,${H} Z`;
    return { value: area("value"), invested: area("invested"), valueLine: line("value"), mid: rows[Math.floor((rows.length - 1) / 2)] };
  }, [res]);

  const maxLump = res.maxLump;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.sun} aria-hidden />
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>NPS <i>calculator</i></h1>
          <p>Project your National Pension System corpus, then decide how much to take as a lump sum and how much becomes a monthly pension. Updated for the 80% lump-sum rule for non-government subscribers.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="nps-m">Monthly contribution</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="nps-m" type="number" inputMode="numeric" min={0} step={500} value={s.monthly}
                onChange={(e) => set({ monthly: Math.max(0, +e.target.value || 0) })} />
            </div>
          </div>

          <div className={styles.two}>
            <div>
              <label className={styles.lab} htmlFor="nps-age">Your age</label>
              <input id="nps-age" className={styles.plain} type="number" inputMode="numeric" min={18} max={74} value={s.age}
                onChange={(e) => { const age = Math.round(clamp(e.target.value, 18, 74)); set({ age, exitAge: Math.max(s.exitAge, age + 1) }); }} />
            </div>
            <div>
              <label className={styles.lab} htmlFor="nps-exit">Exit at <span className={styles.hint}>usually 60</span></label>
              <input id="nps-exit" className={styles.plain} type="number" inputMode="numeric" min={s.age + 1} max={85} value={s.exitAge}
                onChange={(e) => set({ exitAge: Math.max(s.age + 1, Math.round(clamp(e.target.value, 19, 85))) })} />
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="nps-cur">NPS balance so far</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="nps-cur" type="number" inputMode="numeric" min={0} step={1000} value={s.current}
                onChange={(e) => set({ current: Math.max(0, +e.target.value || 0) })} />
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="nps-ret">Expected return <span className={styles.hint}>a year</span></label>
            <div className={styles.retRow}>
              <div className={styles.unit}>
                <input id="nps-ret" type="number" inputMode="decimal" min={0} max={20} step={0.5} value={s.ret}
                  onChange={(e) => set({ ret: clamp(e.target.value, 0, 20) })} />
                <span>%</span>
              </div>
              <div className={styles.chips}>
                {RETURNS.map((r) => (
                  <button key={r} type="button" aria-pressed={s.ret === r} onClick={() => set({ ret: r })}>{r}%</button>
                ))}
              </div>
            </div>
            <p className={styles.under}>Roughly 8% for a debt-heavy mix, 10% for balanced, 12% for mostly equity.</p>
          </div>

          <div className={styles.two}>
            <div>
              <label className={styles.lab} htmlFor="nps-step">Raise it by</label>
              <div className={styles.unit}>
                <input id="nps-step" type="number" inputMode="decimal" min={0} max={30} step={1} value={s.stepUp}
                  onChange={(e) => set({ stepUp: clamp(e.target.value, 0, 30) })} />
                <span>%/yr</span>
              </div>
            </div>
            <div>
              <label className={styles.lab} htmlFor="nps-inf">Inflation</label>
              <div className={styles.unit}>
                <input id="nps-inf" type="number" inputMode="decimal" min={0} max={15} step={0.5} value={s.inflation}
                  onChange={(e) => set({ inflation: clamp(e.target.value, 0, 15) })} />
                <span>%</span>
              </div>
            </div>
          </div>

          <div>
            <span className={styles.lab}>You are</span>
            <div className={styles.seg} role="group" aria-label="Subscriber type">
              {([["private", "Private / all citizen"], ["govt", "Government employee"]] as [Sector, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={s.sector === v}
                  onClick={() => set({ sector: v, lumpPct: Math.min(s.lumpPct, MAX_LUMP[v]) })}>
                  {l} <small>up to {MAX_LUMP[v]}% lump sum</small>
                </button>
              ))}
            </div>
          </div>
        </form>

        <section className={styles.card} aria-live="polite">
          <p className={styles.k}>Corpus at {s.exitAge}</p>
          <div className={styles.big}>{inr(res.corpus)}</div>
          <p className={styles.sub}>
            You put in {short(res.invested)}, growth adds {short(res.gains)}
            {res.invested > 0 && ` (${(res.corpus / res.invested).toFixed(1)}×)`}
          </p>

          <div className={styles.slider}>
            <div className={styles.sliderHead}>
              <label htmlFor="nps-lump">Take as lump sum</label>
              <b>{res.lumpPct}%</b>
            </div>
            <input id="nps-lump" type="range" min={0} max={maxLump} step={5} value={Math.min(s.lumpPct, maxLump)}
              style={{ ["--p" as string]: (Math.min(s.lumpPct, maxLump) / Math.max(1, maxLump)) * 100 + "%" }}
              onChange={(e) => set({ lumpPct: +e.target.value })} />
            <div className={styles.ticks}><span>0%</span>{maxLump > TAX_FREE_PCT && <span className={styles.mark} style={{ left: (TAX_FREE_PCT / maxLump) * 100 + "%" }}>{TAX_FREE_PCT}% tax-free</span>}<span>{maxLump}%</span></div>
            {res.smallCorpus && res.corpus > 0 && <p className={styles.note}>Corpus is {short(SMALL_CORPUS)} or less, so you can take all of it as a lump sum.</p>}
          </div>

          <div className={styles.split}>
            <div className={styles.lumpBox}>
              <span>Lump sum</span>
              <b>{short(res.lump)}</b>
              <small>
                {res.lumpTaxable > 0
                  ? <>{short(res.lumpTaxFree)} tax-free, <em>{short(res.lumpTaxable)} taxable</em></>
                  : "All tax-free"}
              </small>
            </div>
            <div className={styles.penBox}>
              <span>Monthly pension</span>
              <b>{inr(res.pension)}</b>
              <small>from {short(res.annuity)} annuity at {s.annuityRate}%</small>
            </div>
          </div>

          <div className={styles.today}>
            That pension is worth about <b>{inr(res.pensionToday)}</b> a month in today&apos;s money, at {s.inflation}% inflation.
          </div>

          <div className={styles.annRow}>
            <label htmlFor="nps-ann">Annuity rate</label>
            <div className={styles.unit}>
              <input id="nps-ann" type="number" inputMode="decimal" min={0} max={12} step={0.25} value={s.annuityRate}
                onChange={(e) => set({ annuityRate: clamp(e.target.value, 0, 12) })} />
              <span>%</span>
            </div>
          </div>
        </section>
      </div>

      {chart && (
        <section className={`${styles.wrap} ${styles.chartSec}`}>
          <h2>Road to {s.exitAge}</h2>
          <div className={styles.legend}>
            <span style={{ ["--c" as string]: "var(--copper)" }}>Corpus</span>
            <span style={{ ["--c" as string]: "var(--sand)" }}>Money you put in</span>
          </div>
          <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
            aria-label={`Corpus grows to ${short(res.corpus)} by age ${s.exitAge}, from ${short(res.invested)} invested`}>
            <defs>
              <linearGradient id="nps-g" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--copper)" stopOpacity="0.45" />
                <stop offset="1" stopColor="var(--copper)" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <path d={chart.value} fill="url(#nps-g)" />
            <path d={chart.invested} fill="var(--sand)" />
            <path d={chart.valueLine} fill="none" stroke="var(--copper)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className={styles.axis}><span>{s.age}</span><span>{chart.mid.age}: {short(chart.mid.value)}</span><span>{s.exitAge}</span></div>
        </section>
      )}

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>New exit rule:</b> from December 2025, non-government subscribers can take up to 80% as a lump sum at 60, and at least 20% must buy an annuity. Government employees stay at 60% lump sum and 40% annuity.</li>
          <li><b>Small corpus:</b> if the total is ₹8 lakh or less, you can withdraw all of it.</li>
          <li><b>Tax on exit:</b> 60% of the corpus is tax-free as a lump sum. The tax treatment of the extra 20% isn&apos;t settled yet, so this calculator shows it as taxable. Annuity income is taxed at your slab every year.</li>
          <li><b>Tax while saving:</b> in the old regime you can claim up to ₹50,000 under 80CCD(1B), on top of ₹1.5 lakh under 80C. In the new regime, only your employer&apos;s contribution (up to 14% of basic) is deductible, under 80CCD(2).</li>
          <li><b>You can wait:</b> you can defer the lump sum or annuity and stay invested beyond 60. Leaving before 60 means at least 80% must buy an annuity.</li>
          <li><b>Annuity rates</b> are around 6–7% today and are fixed when you buy. Returns are not guaranteed: NPS is market-linked.</li>
        </ul>
        <small>This is an estimate, not financial advice. Check the latest PFRDA rules and your annuity quotes before you exit.</small>
      </section>
    </div>
  );
}
