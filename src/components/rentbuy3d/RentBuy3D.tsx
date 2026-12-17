"use client";

import { useMemo, useRef } from "react";
import { useRentBuy, yrs } from "@/components/rentbuy/useRentBuy";
import City3D from "@/components/three/City3D";
import { fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import ResetButton from "@/components/theme/ResetButton";
import type { RentBuyInputs } from "@/lib/rentbuy";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./rentbuy3d.module.css";

const NOTES = [
  { t: "A fair race", d: "Both sides spend the same each month. Whoever pays less that month invests the difference at your investment return." },
  { t: "Tax is left out", d: "Home loan interest (up to ₹2 lakh) and principal (80C) cut tax only in the old regime. Gains on a sold home and on investments are taxed too." },
  { t: "Rent is cheap here", d: "Indian rents are often 2 to 4% of the price a year against loan rates of 8 to 9%, so buying tends to win only over long stays." },
  { t: "Not just money", d: "Owning brings security and a home you can change; renting brings the freedom to move and no big loan." },
  { t: "Test the guesses", d: "Try lower home growth or investment returns. If the answer flips easily, it's closer than it looks." },
];

type R = ReturnType<typeof useRentBuy>;
type Set = (p: Partial<RentBuyInputs>) => void;

/**
 * Rent vs buy for the 3D theme: its own UI. A house fills up with the share you own as you scroll
 * through the years, beside a growing pile of rent receipts. Then each year's net worth, buying
 * against renting and investing, stands in a small city. Maths and saved inputs come from useRentBuy.
 */
export default function RentBuy3D() {
  const theme = useTheme();
  const motion = useMotion();
  const rb = useRentBuy();
  const { s, res, verdict, breakLine } = rb;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const ownEl = useRef<HTMLSpanElement>(null);
  const rentEl = useRef<HTMLElement>(null);
  const desk = useRef<HTMLElement>(null);
  const city = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  // the share of the home you own, and the rent paid so far, at the end of each year (index 0: day one)
  const track = useMemo(() => {
    const own = [s.down / 100], rent = [0];
    let cum = 0;
    for (const r of res.rows) {
      cum += r.rentYear;
      own.push(r.value > 0 ? Math.max(0, Math.min(1, (r.value - r.balance) / r.value)) : 0);
      rent.push(cum);
    }
    return { own, rent, top: Math.max(1, cum, s.price) };
  }, [res.rows, s.down, s.price]);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.14, 0.7);
    const k = Math.round(y * res.rows.length);
    el.style.setProperty("--y", y.toFixed(4));
    el.style.setProperty("--done", rise(p, 0.72, 0.86).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.72, 0.8)), rise(p, 0.8, 0.9)]);
    el.style.setProperty("--own", track.own[k].toFixed(4));
    el.style.setProperty("--rent", (track.rent[k] / track.top).toFixed(4));
    if (k !== shown.current) {
      shown.current = k;
      if (yrEl.current) yrEl.current.textContent = k === 0 ? "Day one" : `Year ${k}`;
      if (ownEl.current) ownEl.current.textContent = `${Math.round(track.own[k] * 100)}%`;
      if (rentEl.current) rentEl.current.textContent = short(track.rent[k]);
    }
  }, on && motion);
  useQuiet([desk, city], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  const n = res.rows.length;
  const still = vars({ "--y": 1, "--done": 1, "--own": track.own[n].toFixed(4), "--rent": (track.rent[n] / track.top).toFixed(4) });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the house and the rent pile ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="rb3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : still}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.yard}>
              <span className={styles.lawn} />
              <span className={styles.house}>
                <i data-f="front"><u /></i>
                <i data-f="side" />
                <i data-f="roofF" />
                <i data-f="roofB" />
                <i data-f="gable" />
              </span>
              <span className={styles.pile}><i data-f="front" /><i data-f="side" /><i data-f="top" /></span>
            </div>
            <p className={styles.tag}><span><i data-k="own" /> Yours</span><span><i data-k="rent" /> Rent paid</span></p>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Rent vs buy calculator</p>
              <h1 id="rb3-title"><span>Own the walls,</span><span className={shell.fx}>or the difference?</span></h1>
              <p className={shell.lede}>Buy with a loan, or rent the same home and invest what buying would have cost. See which leaves you richer after the years you stay.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Compare for me</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to move in</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}><span ref={yrEl}>Day one</span> · {short(s.price)} home</p>
              <p className={shell.count}><span ref={ownEl}>{s.down}%</span> yours</p>
              <p className={shell.lede}>if you buy. Rent the same home instead and you&apos;d have paid <b ref={rentEl}>₹0</b> by now.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{verdict.k}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{res.winner === "tie" ? "About even" : `+${short(Math.abs(res.gap))}`}</p>
              <p className={shell.lede}>{verdict.line}</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change my numbers <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="rb3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your home</p>
          <h2 id="rb3-desk-h">Same home, two ways.</h2>
        </div>
        <div className={shell.split}>
          <Controls rb={rb} />
          <Result rb={rb} />
        </div>
      </section>

      {res.valid && (
        <section ref={city} className={shell.sec} aria-labelledby="rb3-city-h">
          <div className={shell.head}>
            <p className={shell.kicker}>Year by year</p>
            <h2 id="rb3-city-h">What you&apos;re worth.</h2>
            <p className={shell.lede}>{breakLine} Each year: buying on the left (the home you own, then any investments), renting and investing on the right.</p>
          </div>
          <City3D
            top={Math.max(1, ...res.rows.map((x) => Math.max(x.buyNet, x.rentNet)))}
            label={`Net worth from buying and from renting for each of ${n} years`}
            hint="Tap a year to read it."
            axisY="↑ net worth"
            axisX={`${yrs(s.years)} →`}
            rows={res.rows.map((x) => ({
              key: x.year,
              label: <>Year {x.year}: buying <b>{inr(x.buyNet)}</b>, renting <b>{inr(x.rentNet)}</b>. {x.buyNet >= x.rentNet ? "Buying ahead" : "Renting ahead"} by {inr(Math.abs(x.buyNet - x.rentNet))}</>,
              bars: [
                { parts: [Math.max(0, x.equity), Math.max(0, x.buyNet - x.equity)], colors: ["var(--rb-own)", "var(--rb-own2)"] },
                { parts: [Math.max(0, x.rentNet)], colors: ["var(--rb-rent)"] },
              ],
            }))}
          />
        </section>
      )}

      <section className={shell.sec} aria-labelledby="rb3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="rb3-notes-h">Before you sign.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>An estimate at steady rates, before tax. Prices, rents and returns move.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Num({ id, label, value, unit, min = 0, max, step = 0.5, k, set }: {
  id: string; label: string; value: number; unit: string; min?: number; max: number; step?: number; k: keyof RentBuyInputs; set: Set;
}) {
  return (
    <div className={shell.field}>
      <label className={shell.lab} htmlFor={id}>{label}</label>
      <span className={shell.unit}>
        <input id={id} type="number" inputMode="decimal" min={min} max={max} step={step} value={value}
          onChange={(e) => set({ [k]: Math.max(min, Math.min(max, +e.target.value || 0)) })} />
        <span aria-hidden>{unit}</span>
      </span>
    </div>
  );
}

function Controls({ rb }: { rb: R }) {
  const { s, set, res } = rb;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="rb3-price">Home price <span className={shell.hint}>{short(s.price)}</span></label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="rb3-price" type="number" inputMode="numeric" min={0} step={100000} value={s.price}
            onChange={(e) => set({ price: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="rb3-down">Down payment <span className={shell.hint}>{s.down}% · {short((s.price * s.down) / 100)}</span></label>
        <input id="rb3-down" className={shell.range} type="range" min={10} max={100} step={5} value={Math.min(100, Math.max(10, s.down))}
          style={vars({ "--t": (Math.min(100, Math.max(10, s.down)) - 10) / 90 })} onChange={(e) => set({ down: +e.target.value })} />
      </div>
      <div className={styles.two}>
        <Num id="rb3-rate" label="Loan rate" value={s.loanRate} unit="%" max={20} step={0.05} k="loanRate" set={set} />
        <Num id="rb3-ten" label="Tenure" value={s.tenure} unit="yrs" min={1} max={30} step={1} k="tenure" set={set} />
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="rb3-rent">Monthly rent <span className={shell.hint}>{res.rentToPrice.toFixed(1)}% of price a year</span></label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="rb3-rent" type="number" inputMode="numeric" min={0} step={500} value={s.rent}
            onChange={(e) => set({ rent: Math.max(0, +e.target.value || 0) })} />
        </div>
      </div>
      <div className={styles.two}>
        <Num id="rb3-hike" label="Rent rise" value={s.rentHike} unit="%/yr" max={15} k="rentHike" set={set} />
        <Num id="rb3-grow" label="Home growth" value={s.growth} unit="%/yr" max={15} k="growth" set={set} />
      </div>
      <div className={styles.two}>
        <Num id="rb3-ret" label="Investments earn" value={s.ret} unit="%/yr" max={20} k="ret" set={set} />
        <Num id="rb3-yrs" label="You'll stay" value={s.years} unit="yrs" min={1} max={40} step={1} k="years" set={set} />
      </div>
      <details className={styles.more}>
        <summary>Other costs of owning</summary>
        <div className={styles.three}>
          <Num id="rb3-buy" label="Stamp duty etc." value={s.buyCost} unit="%" max={15} k="buyCost" set={set} />
          <Num id="rb3-up" label="Upkeep a year" value={s.upkeep} unit="%" max={5} step={0.1} k="upkeep" set={set} />
          <Num id="rb3-sell" label="Selling costs" value={s.sellCost} unit="%" max={10} k="sellCost" set={set} />
        </div>
      </details>
      <ResetButton onReset={rb.reset} dirty={rb.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ rb }: { rb: R }) {
  const { s, res, verdict, breakLine } = rb;
  if (!res.valid) return <section className={`${shell.panel} ${shell.sticky}`}><p className={shell.sub}>Enter a home price and the rent for a similar home to compare.</p></section>;
  const top = Math.max(1, res.buyNet, res.rentNet);
  const last = res.rows[res.rows.length - 1];
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>{verdict.k}</p>
        <p className={`${shell.big} ${shell.fx}`}>{res.winner === "tie" ? "About even" : `+${short(Math.abs(res.gap))}`}</p>
        <p className={shell.sub}>{verdict.line} {breakLine}</p>
      </div>
      <div className={styles.duel} role="img" aria-label={`After ${yrs(s.years)}: buying ${inr(res.buyNet)}, renting ${inr(res.rentNet)}`}>
        <span data-k="own" style={vars({ "--w": (Math.max(0, res.buyNet) / top).toFixed(4) })}><i /><b>Buy {short(res.buyNet)}</b></span>
        <span data-k="rent" style={vars({ "--w": (Math.max(0, res.rentNet) / top).toFixed(4) })}><i /><b>Rent {short(res.rentNet)}</b></span>
      </div>
      <dl className={shell.stats}>
        <div><dt>Monthly EMI</dt><dd>{inr(res.emi)}</dd></div>
        <div><dt>Up front to buy</dt><dd>{inr(res.upfront)}</dd></div>
        <div><dt>Interest paid</dt><dd data-neg>{short(res.interestPaid)}</dd></div>
        <div><dt>Rent paid</dt><dd data-neg>{short(res.rentPaid)}</dd></div>
        <div data-wide><dt>Home after {yrs(s.years)}</dt><dd>{inr(last.value)} <small className={shell.hint}>· {inr(last.balance)} still owed</small></dd></div>
      </dl>
    </section>
  );
}
