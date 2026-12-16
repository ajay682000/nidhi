"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { AMOUNTS, MAX_MONTHS, MIN_MONTHS, SLABS, TENURES, tenureText, useRd } from "@/components/rd/useRd";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { fmtDate, inr, iso, short } from "@/lib/ppf";
import { RD_SENIOR_EXTRA, rdValue } from "@/lib/rd";
import shell from "@/components/three/shell3d.module.css";
import styles from "./rd3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const NOTES = [
  { t: "Same date every month", d: "Instalments are due on the same date as your first one. Late instalments usually attract a small penalty." },
  { t: "Tenure", d: "Banks offer 6 months to 10 years, usually in multiples of 3 months. A post office RD runs for 5 years." },
  { t: "The rate is locked", d: "It's fixed when you open the RD and stays the same for the whole tenure, even if rates change later." },
  { t: "Tax", d: "Interest is taxed at your slab every year it accrues, not just at maturity. Banks deduct 10% TDS above ₹50,000 of interest a year (₹1,00,000 for senior citizens)." },
  { t: "Safety", d: "Bank RDs are covered by DICGC insurance up to ₹5 lakh per depositor per bank. Post office RDs are backed by the government." },
];

type Rd = ReturnType<typeof useRd>;

/**
 * RD calculator for the 3D theme: its own UI. Every monthly instalment is a brick.
 * Scroll and the wall lays itself, a row for each year, then interest sets on top as a
 * gold capstone. In the workshop you drag across the wall to change the tenure and tap a
 * row to read that year, and the passbook turns its pages year by year.
 * The maths and saved inputs come from useRd, the same as every other theme.
 */
export default function Rd3D() {
  const theme = useTheme();
  const motion = useMotion();
  const rd = useRd();
  const { s, res, interest, loaded } = rd;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const monthEl = useRef<HTMLSpanElement>(null);
  const inEl = useRef<HTMLSpanElement>(null);
  const valEl = useRef<HTMLSpanElement>(null);
  const meter = useRef<HTMLElement>(null);
  const work = useRef<HTMLElement>(null);
  const book = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  const n = Math.max(1, Math.round(s.months));
  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    // a few bricks are down before you scroll, so the wall is there from the start
    const m = (Math.min(12, n) * 0.6 + rise(p, 0.12, 0.7) * (n - Math.min(12, n) * 0.6));
    el.style.setProperty("--m", m.toFixed(3));
    el.style.setProperty("--done", rise(p, 0.72, 0.86).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const k = Math.floor(m);
    if (k !== shown.current) {
      shown.current = k;
      if (monthEl.current) monthEl.current.textContent = String(k);
      if (inEl.current) inEl.current.textContent = short(s.amt * k);
      if (valEl.current) valEl.current.textContent = short(rdValue(s.amt, res.rate / 100, k, n));
      if (meter.current) meter.current.style.transform = `scaleX(${(k / n).toFixed(4)})`;
    }
  }, on && motion);
  useQuiet([work, book], on);

  const toWork = () => work.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the wall lays itself ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="r3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--m": n, "--done": 1 })}>
          <div className={styles.heroWall} aria-hidden>
            <Wall rd={rd} spin />
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Recurring deposit · {res.rate.toFixed(2)}% for {tenureText(n)}</p>
              <h1 id="r3-title"><span>One brick</span><span className={shell.fx}>every month.</span></h1>
              <p className={shell.lede}>Put away a fixed amount every month and watch the wall go up. Interest is compounded every quarter on each instalment, the way banks and the post office do it.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toWork}>Build your RD</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to lay the bricks</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{inr(s.amt)} a month</p>
              <p className={shell.count}>Month <span ref={monthEl}>0</span> <small className={styles.of}>of {n}</small></p>
              <p className={shell.lede}>You&apos;ve put in <b ref={inEl}>₹0</b>. It&apos;s worth <b ref={valEl}>₹0</b> now.</p>
              <div className={shell.meter}><i ref={meter} /></div>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{loaded ? `Matures on ${fmtDate(res.end)}` : "At maturity"}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.mat)}</p>
              <p className={shell.lede}>{n} bricks of {inr(s.amt)} make {inr(res.inv)}. The gold on top is {inr(interest)} of interest.</p>
              <button type="button" className={shell.secondary} onClick={toWork}>Change the plan <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- the workshop: controls beside a wall you drag ---------- */}
      <section ref={work} className={shell.sec} aria-labelledby="r3-work-h">
        <div className={shell.head}>
          <p className={shell.kicker}>The workshop</p>
          <h2 id="r3-work-h">Build it brick by brick.</h2>
        </div>

        <div className={shell.split}>
          <Controls rd={rd} />

          <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
            <div aria-live="polite">
              <p className={shell.k}>Maturity value</p>
              <p className={`${shell.big} ${shell.fx}`}>{inr(res.mat)}</p>
              <p className={shell.sub}>{loaded ? <>Matures on <b>{fmtDate(res.end)}</b> after {n} instalments</> : " "}</p>
            </div>
            <Workbench rd={rd} />
            <dl className={shell.stats}>
              <div><dt>You deposit</dt><dd>{inr(res.inv)}</dd></div>
              <div><dt>Interest earned</dt><dd>{inr(interest)}</dd></div>
              <div><dt>Rate applied</dt><dd>{res.rate.toFixed(2)}%</dd></div>
              <div><dt>{s.tax ? "Interest after tax" : "Growth"}</dt><dd>{s.tax ? inr(rd.view.afterTax) : res.inv ? "+" + ((interest / res.inv) * 100).toFixed(1) + "%" : "–"}</dd></div>
            </dl>
            {rd.view.tdsRows.length > 0 && (
              <p className={shell.notice}>
                Interest in {rd.view.tdsRows.join(", ")} is over {inr(rd.view.limit)}, so the bank will likely deduct 10% TDS.
                Submit Form {s.senior ? "15H" : "15G"} if your total income is under the taxable limit.
              </p>
            )}
          </section>
        </div>
      </section>

      <Passbook rd={rd} sectionRef={book} />

      <section className={shell.sec} aria-labelledby="r3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="r3-notes-h">Before you start.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>This is an estimate using the standard quarterly-compounding formula. Your bank may round each quarter&apos;s interest, so its figure can be off by a few rupees.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ rd }: { rd: Rd }) {
  const { s, set, setMonths, today, loaded, view } = rd;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="r3-amt">Monthly instalment <span className={shell.hint}>one brick</span></label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="r3-amt" type="number" inputMode="numeric" min={0} step={500} value={s.amt}
            onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
        </div>
        <div className={styles.bricks}>
          {AMOUNTS.map((v, i) => (
            <button key={v} type="button" aria-pressed={s.amt === v} onClick={() => set({ amt: v })}>
              <i aria-hidden style={vars({ "--s": 0.55 + i * 0.12 })} />{short(v)}
            </button>
          ))}
        </div>
        {view.warn && <p className={shell.warn}>{view.warn}</p>}
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="r3-ten-l">Tenure <span className={shell.hint}>{tenureText(s.months)} · {s.months} bricks</span></span>
        <div className={styles.stepper} role="group" aria-labelledby="r3-ten-l">
          <button type="button" aria-label="Three months less" onClick={() => setMonths(Math.max(MIN_MONTHS, s.months - 3))}>−</button>
          <span className={shell.unit}>
            <input id="r3-months" aria-label="Tenure in months" type="number" inputMode="numeric" min={MIN_MONTHS} max={MAX_MONTHS} value={s.months}
              onChange={(e) => setMonths(+e.target.value)} />
            <span aria-hidden>mo</span>
          </span>
          <button type="button" aria-label="Three months more" onClick={() => setMonths(Math.min(MAX_MONTHS, s.months + 3))}>+</button>
        </div>
        <div className={shell.chips}>
          {TENURES.map((m) => (
            <button key={m} type="button" aria-pressed={s.months === m} onClick={() => set({ months: m })}>{m / 12} yr</button>
          ))}
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="r3-rate">Interest rate <span className={shell.hint}>% a year, from your bank</span></label>
        <div className={styles.rateRow}>
          <input type="range" className={shell.range} min={3} max={10} step={0.05} aria-label="Interest rate slider" value={Math.min(10, Math.max(3, s.rate))}
            style={vars({ "--t": (Math.min(10, Math.max(3, s.rate)) - 3) / 7 })} onChange={(e) => set({ rate: +e.target.value })} />
          <span className={shell.unit}>
            <input id="r3-rate" type="number" inputMode="decimal" min={0.1} max={15} step={0.05} value={s.rate}
              onChange={(e) => { const v = +e.target.value; if (v > 0 && v <= 15) set({ rate: v }); }} />
            <span aria-hidden>%</span>
          </span>
        </div>
        <label className={shell.switch}>
          <input type="checkbox" role="switch" checked={s.senior} onChange={(e) => set({ senior: e.target.checked })} />
          <i aria-hidden />
          Senior citizen <span className={shell.hint}>+{RD_SENIOR_EXTRA}% at most banks</span>
        </label>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="r3-start">First instalment</label>
        <input id="r3-start" className={shell.date} type="date" value={s.start || (loaded ? iso(today) : "")} onChange={(e) => set({ start: e.target.value })} />
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="r3-tax">Tax slab <span className={shell.hint}>interest is taxed as income</span></span>
        <div className={shell.chips} role="radiogroup" aria-labelledby="r3-tax">
          {SLABS.map((t) => (
            <button key={t} type="button" role="radio" className={shell.key} aria-checked={s.tax === t} onClick={() => set({ tax: t })}>{t === 0 ? "Ignore tax" : t + "%"}</button>
          ))}
        </div>
      </div>
      <ResetButton onReset={rd.reset} dirty={rd.dirty} className={shell.reset} />
    </form>
  );
}

/** The wall itself: n bricks, a row a year, with interest as a gold capstone. */
function Wall({ rd, spin, picked, live }: { rd: Rd; spin?: boolean; picked?: number | null; live?: boolean }) {
  const { s, res, interest } = rd;
  const n = Math.max(1, Math.round(s.months));
  const rows = Math.ceil(n / 12);
  const cap = res.mat ? clamp(interest / res.mat, 0, 1) : 0;
  return (
    <div className={styles.wallTurn} data-spin={spin || undefined}>
      <div className={styles.wall} data-live={live || undefined} style={vars({ "--rows": rows })}>
        <span className={styles.ground} />
        {Array.from({ length: n }, (_, k) => (
          <i key={k} className={styles.brick} data-on={picked != null && Math.floor(k / 12) === picked ? "" : undefined}
            style={vars({ "--k": k, "--c": k % 12, "--r": Math.floor(k / 12), "--o": Math.floor(k / 12) % 2 ? 0.5 : 0 })} />
        ))}
        <span className={styles.cap} style={vars({ "--rows": rows, "--ch": (0.4 + cap * 6).toFixed(3) })}>
          <b>+{short(interest)}</b>
        </span>
      </div>
    </div>
  );
}

/** The wall in the workshop: drag across it to set the tenure, tap a row to read that year. */
function Workbench({ rd }: { rd: Rd }) {
  const { s, setMonths, res } = rd;
  const box = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const n = Math.round(s.months);
  const row = picked != null && picked < res.rows.length ? res.rows[picked] : null;

  /** Where on the wall the pointer is: a month (1-based) and a row. */
  const at = (x: number, y: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return null;
    const col = clamp(Math.floor(((x - r.left) / r.width) * 12), 0, 11);
    const rw = clamp(Math.floor(((r.bottom - y) / r.height) * 10), 0, 9);
    return { m: rw * 12 + col + 1, row: rw };
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus();
    const x0 = e.clientX, y0 = e.clientY;
    drag(e, (dx, dy) => {
      const a = at(x0 + dx, y0 + dy);
      if (a) setMonths(clamp(Math.ceil(a.m / 3) * 3, MIN_MONTHS, MAX_MONTHS));
    }, (moved) => {
      if (moved) { setPicked(null); return; }
      const a = at(x0, y0);
      if (a && a.row < Math.ceil(n / 12)) setPicked((p) => (p === a.row ? null : a.row));
    });
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3, PageUp: 12, PageDown: -12 }[e.key];
    if (d == null) return;
    e.preventDefault();
    setMonths(clamp(n + d, MIN_MONTHS, MAX_MONTHS));
  };

  return (
    <div className={styles.bench}>
      <div ref={box} className={styles.benchBox} role="slider" tabIndex={0} aria-label="Tenure in months. Drag across the wall or use the arrow keys."
        aria-valuemin={MIN_MONTHS} aria-valuemax={MAX_MONTHS} aria-valuenow={n} aria-valuetext={tenureText(n)}
        onPointerDown={down} onKeyDown={key}>
        <Wall rd={rd} picked={picked} live />
      </div>
      <p className={styles.readout} aria-live="polite">
        {row
          ? <><b>{row.label}</b> · put in {inr(row.deposited)} · interest {inr(row.interest)} · balance {inr(row.close)}</>
          : <><span>↔ Drag across the wall to change the tenure</span><span>Tap a row to see that year</span></>}
      </p>
    </div>
  );
}

/** A passbook on the desk: one spread per year; the page turns as you move through. */
function Passbook({ rd, sectionRef }: { rd: Rd; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { res, loaded, s } = rd;
  const [yr, setYr] = useState(0);
  const [dir, setDir] = useState(1);
  const i = Math.min(yr, res.rows.length - 1);
  const row = res.rows[i];
  const go = (k: number) => { const t = clamp(k, 0, res.rows.length - 1); if (t === i) return; setDir(t > i ? 1 : -1); setYr(t); };
  const deposited = res.rows.slice(0, i + 1).reduce((a, o) => a + o.deposited, 0);

  return (
    <>
      <section ref={sectionRef} className={shell.sec} aria-labelledby="r3-book-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Year by year</p>
          <h2 id="r3-book-h">Turn the passbook.</h2>
        </div>

        <div className={styles.desk}>
          <div className={styles.book}>
            <div className={styles.pageL}>
              <p className={styles.bank}>Recurring deposit · passbook</p>
              <ol className={styles.years} role="tablist" aria-label="Year">
                {res.rows.map((o, k) => (
                  <li key={o.label}>
                    <button type="button" role="tab" aria-selected={k === i} onClick={() => go(k)}>
                      <span>{o.label}</span><b>{short(o.close)}</b>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <div className={styles.pageR} role="tabpanel" aria-live="polite">
              <p className={styles.bank}>{row.label}{loaded ? ` · until ${fmtDate(row.to)}` : ""}</p>
              <dl className={styles.entries}>
                <div><dt>Instalments this year</dt><dd>{Math.round(row.deposited / (s.amt || 1))} × {inr(s.amt)}</dd></div>
                <div><dt>Put in this year</dt><dd>{inr(row.deposited)}</dd></div>
                <div><dt>Interest this year</dt><dd data-gold>+{inr(row.interest)}</dd></div>
                <div><dt>Put in so far</dt><dd>{inr(deposited)}</dd></div>
                <div data-total><dt>Balance</dt><dd>{inr(row.close)}</dd></div>
              </dl>
              <div className={styles.turns}>
                <button type="button" aria-label="Previous year" disabled={i === 0} onClick={() => go(i - 1)}>←</button>
                <span>{i + 1} / {res.rows.length}</span>
                <button type="button" aria-label="Next year" disabled={i === res.rows.length - 1} onClick={() => go(i + 1)}>→</button>
              </div>
            </div>
            <span key={`${i}-${dir}`} className={styles.leaf} data-dir={dir} aria-hidden />
          </div>
        </div>
      </section>

      <details className={shell.table}>
        <summary>See every year as a table</summary>
        <div className={shell.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Until</th><th>Deposited</th><th>Interest</th><th>Balance</th></tr></thead>
            <tbody>
              {res.rows.map((o) => (
                <tr key={o.label}><td>{o.label}</td><td>{loaded ? fmtDate(o.to) : ""}</td><td>{inr(o.deposited)}</td><td>{inr(o.interest)}</td><td>{inr(o.close)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
