"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { PRESETS, SLABS, useNsc } from "@/components/nsc/useNsc";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { fmtDate, inr, iso, short } from "@/lib/ppf";
import { LIMIT_80C, NSC_MIN, NSC_RATE, NSC_TERM } from "@/lib/nsc";
import shell from "@/components/three/shell3d.module.css";
import styles from "./nsc3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "Interest is 7.7%", d: "For October–December 2026, unchanged since April 2023. The rate when you buy stays fixed for all 5 years." },
  { t: "Buying", d: "At any post office, or online through India Post's internet banking. ₹1,000 minimum in multiples of ₹100, with no upper limit. Certificates are now issued electronically." },
  { t: "Locked for 5 years", d: "You can only cash it early if the holder dies, or on a court order or if a pledge is enforced." },
  { t: "Use as security", d: "You can pledge an NSC to a bank for a loan." },
  { t: "Tax", d: "There's no TDS, but the interest is taxable. Declare it every year as accrued, or all at maturity. In the old regime, years 1–4 interest qualifies for 80C again." },
];

type Nsc = ReturnType<typeof useNsc>;

/**
 * NSC calculator for the 3D theme: its own UI. Scroll and the certificate fans out a sheet
 * for each year, then gathers and takes a gold seal. A balance scale weighs the old tax
 * regime against the new one and tips toward what you keep, and the five years stand as
 * a ziggurat of interest you can turn and climb.
 * The maths and saved inputs come from useNsc, the same as every other theme.
 */
export default function Nsc3D() {
  const theme = useTheme();
  const motion = useMotion();
  const nsc = useNsc();
  const { s, res, loaded, matures } = nsc;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const valEl = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const zig = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = 0.6 + rise(p, 0.12, 0.66) * (NSC_TERM - 0.6);
    el.style.setProperty("--y", y.toFixed(3));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const k = clamp(Math.ceil(y - 0.5), 1, NSC_TERM);
    if (k !== shown.current) {
      shown.current = k;
      if (yrEl.current) yrEl.current.textContent = String(k);
      if (valEl.current) valEl.current.textContent = inr(res.rows[k - 1].closing);
    }
  }, on && motion);
  useQuiet([desk, zig], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the certificate fans out, a sheet a year ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="n3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": NSC_TERM, "--done": 1 })}>
          <div className={styles.fanWrap} aria-hidden>
            <div className={styles.fan}>
              {res.rows.map((r, k) => (
                <div key={r.year} className={styles.sheet} style={vars({ "--k": k })}>
                  <span className={styles.sheetTop}>National Savings Certificate</span>
                  <span className={styles.sheetYr}>Year {r.year}</span>
                  <b>{short(r.closing)}</b>
                  <span className={styles.sheetInt}>+{inr(r.interest)}</span>
                  <i className={styles.guilloche} />
                </div>
              ))}
              <span className={styles.wax}><b>{NSC_TERM}</b><small>years</small></span>
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> National Savings Certificate · VIII issue</p>
              <h1 id="n3-title"><span>Buy it once.</span><span className={shell.fx}>Five years, sealed.</span></h1>
              <p className={shell.lede}>A 5-year post office certificate. Interest compounds every year and is paid with your money at the end.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Buy a certificate</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to fan it out</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{s.rate}% a year, compounded yearly</p>
              <p className={shell.count}>Year <span ref={yrEl}>1</span> <small className={styles.of}>of {NSC_TERM}</small></p>
              <p className={shell.lede}>The certificate is worth <b ref={valEl}>₹0</b>. Each year&apos;s interest is added in, so the next year earns on more.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{loaded ? `Matures on ${fmtDate(matures)}` : "At maturity"}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.maturity)}</p>
              <p className={shell.lede}>Interest {inr(res.interest)}. Your money grows {res.multiple ? res.multiple.toFixed(3) : 0}×.</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the amount <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- the desk: controls and the tax scale ---------- */}
      <section ref={desk} className={shell.sec} aria-labelledby="n3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>The desk</p>
          <h2 id="n3-desk-h">Weigh it after tax.</h2>
        </div>
        <div className={shell.split}>
          <Controls nsc={nsc} />
          <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
            <div aria-live="polite">
              <p className={shell.k}>Maturity value</p>
              <p className={`${shell.big} ${shell.fx}`}>{inr(res.maturity)}</p>
              <p className={shell.sub}>Interest {inr(res.interest)} · {loaded ? `matures ${fmtDate(matures)}` : "in 5 years"}</p>
            </div>
            <Scale nsc={nsc} />
          </section>
        </div>
      </section>

      <Ziggurat nsc={nsc} sectionRef={zig} />

      <section className={shell.sec} aria-labelledby="n3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="n3-notes-h">On the back of the certificate.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate, not tax advice. Check the current rate with your post office.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ nsc }: { nsc: Nsc }) {
  const { s, set, today, loaded } = nsc;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="n3-amt">Amount invested <span className={shell.hint}>face value</span></label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="n3-amt" type="number" inputMode="numeric" min={0} step={100} value={s.amount}
            onChange={(e) => set({ amount: Math.max(0, +e.target.value || 0) })} />
        </div>
        <div className={shell.chips}>
          {PRESETS.map((v) => <button key={v} type="button" aria-pressed={s.amount === v} onClick={() => set({ amount: v })}>{short(v)}</button>)}
        </div>
        {s.amount > 0 && s.amount < NSC_MIN && <p className={shell.warn}>The minimum is {inr(NSC_MIN)}, in multiples of ₹100.</p>}
      </div>

      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="n3-date">Bought on</label>
          <input id="n3-date" className={shell.date} type="date" value={s.purchase || (loaded ? iso(today) : "")} onChange={(e) => set({ purchase: e.target.value })} />
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="n3-rate">Interest</label>
          <span className={shell.unit}>
            <input id="n3-rate" type="number" inputMode="decimal" min={0} max={15} step={0.1} value={s.rate}
              onChange={(e) => set({ rate: Math.max(0, Math.min(15, +e.target.value || 0)) })} />
            <span aria-hidden>%</span>
          </span>
        </div>
      </div>
      {s.rate !== NSC_RATE && <button type="button" className={styles.reset} onClick={() => set({ rate: NSC_RATE })}>Use the current rate ({NSC_RATE}%)</button>}

      <fieldset className={styles.taxIn}>
        <legend>For the tax picture</legend>
        <div className={shell.field}>
          <span className={shell.lab} id="n3-slab">Your slab</span>
          <div className={shell.chips} role="radiogroup" aria-labelledby="n3-slab">
            {SLABS.map((x) => <button key={x} type="button" role="radio" className={shell.key} aria-checked={s.slab === x} onClick={() => set({ slab: x })}>{x === 0 ? "No tax" : `${x}%`}</button>)}
          </div>
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="n3-room">80C room left <span className={shell.hint}>this year</span></label>
          <div className={styles.roomRow}>
            <input type="range" className={shell.range} min={0} max={LIMIT_80C} step={5000} aria-label="80C room slider" value={s.room80c}
              style={vars({ "--t": s.room80c / LIMIT_80C })} onChange={(e) => set({ room80c: +e.target.value })} />
            <span className={shell.money}>
              <span aria-hidden>₹</span>
              <input id="n3-room" type="number" inputMode="numeric" min={0} max={LIMIT_80C} step={1000} value={s.room80c}
                onChange={(e) => set({ room80c: Math.max(0, Math.min(LIMIT_80C, +e.target.value || 0)) })} />
            </span>
          </div>
          <p className={shell.under}>₹1.5 lakh minus what you&apos;ve already put in PPF, ELSS, insurance and so on this year.</p>
        </div>
      </fieldset>
      <ResetButton onReset={nsc.reset} dirty={nsc.dirty} className={shell.reset} />
    </form>
  );
}

/** A balance scale: each pan holds what you keep in that regime, and the beam tips to the heavier. */
function Scale({ nsc }: { nsc: Nsc }) {
  const { s, res, better } = nsc;
  const [pick, setPick] = useState<"old" | "new" | null>(null);
  const shownRegime = pick ?? better;
  const o = res.oldRegime.net, n = res.newRegime.net;
  const top = Math.max(o, n) || 1;
  // tilt toward the heavier pan: a few degrees for every 1% of difference, capped
  const tilt = clamp(((o - n) / top) * 300, -14, 14);
  const coins = (v: number) => Math.max(2, Math.round((v / top) * 9));
  const pan = (side: "old" | "new", v: number) => (
    <button type="button" className={styles.pan} data-side={side} aria-pressed={shownRegime === side} onClick={() => setPick(side)}
      aria-label={`${side === "old" ? "Old" : "New"} regime: you keep ${inr(v)}`}>
      <span className={styles.chains} aria-hidden />
      <span className={styles.dish} aria-hidden>
        {Array.from({ length: coins(v) }, (_, k) => <i key={k} style={vars({ "--k": k })} />)}
      </span>
      <span className={styles.panLab}><b>{side === "old" ? "Old regime" : "New regime"}</b>{short(v)}{better === side && s.slab > 0 ? <em>keeps more</em> : null}</span>
    </button>
  );

  return (
    <div className={styles.scaleBox}>
      <div className={styles.scale} style={vars({ "--tilt": `${tilt.toFixed(2)}deg` })}>
        <span className={styles.pillar} aria-hidden />
        <div className={styles.beam}>
          <span className={styles.bar} aria-hidden />
          <div className={styles.hangL}>{pan("old", o)}</div>
          <div className={styles.hangR}>{pan("new", n)}</div>
        </div>
        <span className={styles.base} aria-hidden />
      </div>

      <div className={styles.regime} aria-live="polite">
        {shownRegime === "old" ? (
          <>
            <h3>Old regime <small>with 80C room each year</small></h3>
            <dl>
              <div><dt>Tax saved on the deposit</dt><dd data-pos>+{inr(res.oldRegime.saving)}</dd></div>
              <div><dt>Tax on year 5 interest</dt><dd data-neg>−{inr(res.oldRegime.tax)}</dd></div>
              <div data-net><dt>What you keep</dt><dd>{inr(res.oldRegime.net)}</dd></div>
            </dl>
            <p>Works out to <b>{res.oldRegime.yieldPct.toFixed(2)}%</b> a year, counting the tax saved.</p>
          </>
        ) : (
          <>
            <h3>New regime</h3>
            <dl>
              <div><dt>Tax on interest, all 5 years</dt><dd data-neg>−{inr(res.newRegime.tax)}</dd></div>
              <div><dt>80C saving</dt><dd>None</dd></div>
              <div data-net><dt>What you keep</dt><dd>{inr(res.newRegime.net)}</dd></div>
            </dl>
            <p>Works out to <b>{res.newRegime.yieldPct.toFixed(2)}%</b> a year after tax.</p>
          </>
        )}
      </div>
      <p className={shell.small}>
        {s.slab === 0
          ? "With no tax to pay, both regimes give you the full maturity value."
          : `Tap a pan to read it. In the old regime, interest for years 1 to 4 is taxable but can be claimed under 80C as reinvested, so it cancels out if you have 80C room in those years. The deposit counts for ${inr(res.depositDeduction)} of 80C this year.`}
      </p>
    </div>
  );
}

/** The five years as a ziggurat: the deposit as the base, a gold tier of interest for each year. Drag to turn. */
function Ziggurat({ nsc, sectionRef }: { nsc: Nsc; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { s, res } = nsc;
  const [sel, setSel] = useState(NSC_TERM - 1);
  const [ry, setRy] = useState(-32);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const row = res.rows[sel];
  const maxI = Math.max(...res.rows.map((r) => r.interest)) || 1;

  const turn = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const r0 = ry;
    drag(e, (dx) => setRy(clamp(r0 + dx * 0.4, -80, 80)));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (d == null) return;
    e.preventDefault();
    const to = clamp(sel + d, 0, NSC_TERM - 1);
    setSel(to);
    refs.current[to]?.focus();
  };

  return (
    <>
      <section ref={sectionRef} className={shell.sec} aria-labelledby="n3-zig-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Five steps up</p>
          <h2 id="n3-zig-h">Climb the ziggurat.</h2>
          <p>Your deposit is the base. Each year&apos;s interest sets on top as a gold tier, and each tier is thicker than the last because it earns on everything below it.</p>
        </div>

        <div className={styles.zigGrid}>
          <div className={styles.zigStage} onPointerDown={turn} aria-hidden>
            <div className={styles.zig} style={vars({ "--ry": `${ry}deg` })}>
              <span className={styles.zigFloor} />
              <Tier w={1} h={0.9} kind="base" label={short(s.amount)} />
              {res.rows.map((r, k) => (
                <Tier key={r.year} w={0.86 - k * 0.13} h={0.22 + (r.interest / maxI) * 0.5} kind={k === sel ? "on" : "gold"} label={`Y${r.year}`} onPick={() => setSel(k)} />
              ))}
            </div>
            <p className={styles.turnHint}>↔ Drag to turn · tap a tier</p>
          </div>

          <div className={styles.zigSide}>
            <div className={styles.tiers} role="radiogroup" aria-label="Year" onKeyDown={key}>
              {res.rows.map((r, k) => (
                <button key={r.year} ref={(el) => { refs.current[k] = el; }} type="button" role="radio" aria-checked={k === sel} tabIndex={k === sel ? 0 : -1} onClick={() => setSel(k)}>
                  <span>Year {r.year}</span><b>+{short(r.interest)}</b>
                </button>
              )).reverse()}
            </div>
            <dl className={shell.stats} aria-live="polite">
              <div><dt>Opening, year {row.year}</dt><dd>{inr(row.opening)}</dd></div>
              <div><dt>Interest</dt><dd data-pos>+{inr(row.interest)}</dd></div>
              <div><dt>Closing</dt><dd>{inr(row.closing)}</dd></div>
              <div><dt>Interest under 80C?</dt><dd>{row.claim80c ? "Yes, as reinvested" : "No, paid out"}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <details className={shell.table}>
        <summary>See the five years as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Opening</th><th>Interest</th><th>Closing</th><th>Interest under 80C?</th></tr></thead>
            <tbody>
              {res.rows.map((r) => (
                <tr key={r.year}><td>{r.year}</td><td>{inr(r.opening)}</td><td>{inr(r.interest)}</td><td>{inr(r.closing)}</td><td>{r.claim80c ? "Yes, as reinvested" : "No, paid out"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Tier({ w, h, kind, label, onPick }: { w: number; h: number; kind: "base" | "gold" | "on"; label: string; onPick?: () => void }) {
  return (
    <span className={styles.tier} data-k={kind} style={vars({ "--w": w.toFixed(3), "--h": h.toFixed(3) })} onClick={onPick}>
      <i /><i /><i /><i /><i data-top><b>{label}</b></i>
    </span>
  );
}
