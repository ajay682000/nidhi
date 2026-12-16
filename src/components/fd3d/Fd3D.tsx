"use client";

import {
  useEffect, useId, useRef, useState, useSyncExternalStore,
  type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent,
} from "react";
import { stage } from "@/components/three/stage";
import { AMOUNTS, COMPS, PAYOUTS, PAY_WORD, SLABS, TENURES, useFd } from "@/components/fd/useFd";
import { useTheme } from "@/lib/theme";
import { SENIOR_EXTRA, type FdRow, type Payout } from "@/lib/fd";
import { fmtDate, inr, iso, short } from "@/lib/ppf";
import styles from "./fd3d.module.css";
import ResetButton from "@/components/theme/ResetButton";
import shell from "@/components/three/shell3d.module.css";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rise = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const vars = (o: Record<string, string | number>) => o as CSSProperties;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

const REDUCE = "(prefers-reduced-motion: reduce)";
const subMotion = (cb: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useMotion = () => useSyncExternalStore(subMotion, () => !window.matchMedia(REDUCE).matches, () => true);

const NOTES = [
  { t: "Rates differ by bank and tenure", d: "Use the rate your bank quotes for the exact tenure you pick. Small finance banks usually pay more than large banks." },
  { t: "Compounding", d: "Most banks compound quarterly. Deposits under 6 months get simple interest." },
  { t: "Monthly payout", d: "It is a little less than a third of the quarterly payout, because the bank discounts it for paying you earlier." },
  { t: "Tax", d: "Interest is added to your income and taxed at your slab. Banks deduct 10% TDS when a year's interest passes ₹50,000 (₹1,00,000 for senior citizens)." },
  { t: "Tax-saver FD", d: "A 5-year lock-in FD qualifies for Section 80C deductions under the old regime. It can't be broken early." },
  { t: "Safety", d: "DICGC insures up to ₹5 lakh per depositor per bank, interest included." },
  { t: "Breaking an FD early", d: "It usually costs 0.5–1% off the rate for the period it actually ran." },
];

/**
 * FD calculator for the 3D theme: its own UI, not a restyle of the shared one.
 * An hourglass drains your deposit into a bigger pile as you scroll. Below it, a
 * desk of physical controls sits beside a deposit certificate that tilts and turns
 * over, and a 3D staircase of the years. A tear-off calendar then walks through each
 * year, and a carousel turns through the fine print. The maths and saved inputs come
 * from useFd, the same as every other theme.
 */
export default function Fd3D() {
  const theme = useTheme();
  const motion = useMotion();
  const fd = useFd();
  const { s, set, view, res, cum, loaded, today } = fd;
  const rows = res.rows;

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yearEl = useRef<HTMLSpanElement>(null);
  const valEl = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const cal = useRef<HTMLElement>(null);

  // What has come back so far, at the end of each year: principal plus interest earned.
  const so = rows.reduce<number[]>((a, r) => { a.push((a[a.length - 1] ?? s.amt) + r.interest); return a; }, []);

  // The hourglass scene, driven by scroll. It also quiets the coin field over dense content.
  useEffect(() => {
    if (theme !== "3d") return;
    let raf = 0, last = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const vh = window.innerHeight;
      const h = hero.current, el = pin.current;
      if (h && el && motion) {
        const r = h.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        if (Math.abs(p - last) > 0.0005) {
          last = p;
          const fall = rise(p, 0.16, 0.72);
          el.style.setProperty("--fall", fall.toFixed(4));
          el.style.setProperty("--flow", fall > 0.01 && fall < 0.99 ? "1" : "0");
          el.style.setProperty("--done", rise(p, 0.72, 0.86).toFixed(4));
          const show = [1 - rise(p, 0.06, 0.16), rise(p, 0.17, 0.25) * (1 - rise(p, 0.7, 0.77)), rise(p, 0.78, 0.86)];
          steps.current.forEach((st, i) => {
            if (!st) return;
            const o = show[i];
            st.style.opacity = String(o);
            st.style.transform = `translate3d(0, ${(1 - o) * (i === 0 && p > 0.05 ? -36 : 36)}px, 0)`;
            st.style.filter = o > 0.98 ? "" : `blur(${(1 - o) * 7}px)`;
            st.style.visibility = o < 0.01 ? "hidden" : "visible";
          });
          const n = so.length;
          const k = Math.max(1, Math.min(n, Math.ceil(fall * n)));
          if (yearEl.current) yearEl.current.textContent = rows[k - 1]?.label ?? "";
          if (valEl.current) valEl.current.textContent = inr(fall === 0 ? s.amt : so[k - 1] ?? s.amt);
          if (bar.current) bar.current.style.transform = `scaleX(${fall})`;
        }
      }
      let quiet = 0;
      for (const sec of [desk.current, cal.current]) {
        if (!sec) continue;
        const r = sec.getBoundingClientRect();
        if (r.top < vh * 0.55 && r.bottom > vh * 0.45) quiet = 1;
      }
      stage.quiet = quiet;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); stage.quiet = 0; };
  }, [theme, motion, so, rows, s.amt]);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  const term = [s.y ? plural(+s.y, "year") : "", s.m ? plural(+s.m, "month") : "", s.d ? plural(+s.d, "day") : ""].filter(Boolean).join(" ") || "no time";
  const headline = cum ? res.mat : res.interest;

  return (
    <div className={`${styles.root} nd-3d-own`}>
      {/* ---------- the hourglass ---------- */}
      <section ref={hero} className={styles.hero} aria-labelledby="f3-title">
        <div ref={pin} className={styles.pin}>
          <Hourglass top={short(s.amt)} bottom={short(s.amt + res.interest)} />

          <div ref={(el) => { steps.current[0] = el; }} className={`${styles.step} ${styles.s0}`}>
            <div>
              <p className={styles.eyebrow}><i /> Fixed deposit · {res.rate.toFixed(2)}% for {term}</p>
              <h1 id="f3-title"><span>Park it.</span><span className={styles.gold}>Let time pay you.</span></h1>
              <p className={styles.lede}>
                Lock in a sum, pick a tenure and see what comes back. Works the way Indian banks do: quarterly compounding,
                simple interest for short deposits, and payout options.
              </p>
              <div className={styles.ctas}>
                <button type="button" className={styles.primary} onClick={toDesk}>Set your deposit</button>
                <span className={styles.cue} aria-hidden><i /> Scroll to turn time</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${styles.step} ${styles.s1}`} aria-hidden>
            <div>
              <p className={styles.kicker}>{short(s.amt)} at {res.rate.toFixed(2)}% · {term}</p>
              <h2>Watch the sand<br /><span className={styles.gold}>turn into interest.</span></h2>
              <p className={styles.counter}><span ref={yearEl}>{rows[0]?.label}</span> · <span ref={valEl}>{inr(s.amt)}</span></p>
              <span className={styles.track}><span ref={bar} /></span>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${styles.step} ${styles.s2}`}>
            <div>
              <p className={styles.kicker}>{cum ? "Comes back at maturity" : "Paid out over the term"}{loaded ? ` · ${fmtDate(res.end)}` : ""}</p>
              <p className={styles.heroNum}>{inr(headline)}</p>
              <p className={styles.lede}>
                You deposit {inr(s.amt)}. Interest adds {inr(res.interest)}
                {s.tax > 0 ? `, or ${inr(view.afterTax)} after ${s.tax}% tax` : ""}.
              </p>
              <button type="button" className={styles.secondary} onClick={toDesk}>Set your deposit <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- the desk: controls beside the certificate and the staircase ---------- */}
      <section ref={desk} className={styles.desk} aria-labelledby="f3-desk-h">
        <div className={styles.head}>
          <p className={styles.kicker}>The deposit desk</p>
          <h2 id="f3-desk-h">Fill in the slip.</h2>
        </div>

        <div className={styles.grid}>
          <form className={styles.slip} onSubmit={(e) => e.preventDefault()} noValidate>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="f3-amt">Deposit amount</label>
              <div className={styles.amount}>
                <span aria-hidden>₹</span>
                <input id="f3-amt" type="number" inputMode="numeric" min={0} step={1000} value={s.amt}
                  onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
              </div>
              <div className={styles.bundles} role="group" aria-label="Quick amounts">
                {AMOUNTS.map((v, j) => (
                  <button key={v} type="button" aria-pressed={s.amt === v} onClick={() => set({ amt: v })}>
                    <span className={styles.bundle} aria-hidden>
                      {Array.from({ length: [2, 3, 5, 7][j] }, (_, i) => <i key={i} style={vars({ "--i": i })} />)}
                    </span>
                    <b>{short(v)}</b>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.field}>
              <div className={styles.rateHead}>
                <label className={styles.lab} htmlFor="f3-rate">Interest rate <span className={styles.hint}>% a year, from your bank</span></label>
                <span className={styles.rateNum}>
                  <input id="f3-rate" type="number" inputMode="decimal" min={0.1} max={15} step={0.05} value={s.rate}
                    onChange={(e) => { const v = +e.target.value; if (v > 0 && v <= 15) set({ rate: v }); }} />
                  <span aria-hidden>%</span>
                </span>
              </div>
              <div className={styles.rail} style={vars({ "--t": clamp((s.rate - 3) / 7) })}>
                <span className={styles.railFill} aria-hidden />
                <input type="range" min={3} max={10} step={0.05} aria-label="Interest rate slider" value={s.rate}
                  onChange={(e) => set({ rate: +e.target.value })} />
              </div>
              <div className={styles.railScale} aria-hidden><span>3%</span><span>6.5%</span><span>10%</span></div>
              <label className={styles.switch}>
                <input type="checkbox" role="switch" checked={s.senior} onChange={(e) => set({ senior: e.target.checked })} />
                <span className={styles.track2} aria-hidden><i /></span>
                <span>Senior citizen <small>adds {SENIOR_EXTRA}% at most banks</small></span>
              </label>
            </div>

            <div className={styles.field}>
              <span className={styles.lab} id="f3-ten-l">Tenure</span>
              <div className={styles.flaps} role="group" aria-labelledby="f3-ten-l">
                <Flap label="years" value={+s.y || 0} max={20} onChange={(v) => set({ y: v })} />
                <Flap label="months" value={+s.m || 0} max={11} onChange={(v) => set({ m: v })} />
                <Flap label="days" value={+s.d || 0} max={365} onChange={(v) => set({ d: v })} />
              </div>
              <div className={styles.tabs} role="group" aria-label="Common tenures">
                {TENURES.map((t) => (
                  <button key={t.label} type="button" aria-pressed={fd.tenureMatch(t)} onClick={() => set({ y: t.y, m: t.m, d: t.d })}>{t.label}</button>
                ))}
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="f3-start">Start date <span className={styles.hint}>defaults to today</span></label>
              <div className={styles.inrow}>
                <input id="f3-start" type="date" className={styles.date} value={s.start || (loaded ? iso(today) : "")}
                  onChange={(e) => set({ start: e.target.value })} />
                <button type="button" className={styles.small} onClick={() => set({ start: "" })}>Today</button>
              </div>
            </div>

            <Keys id="f3-pay" label="Interest paid" value={s.payout} onChange={(v) => set({ payout: v })}
              options={PAYOUTS.map((p) => ({ v: p.v, label: p.label }))} />
            {cum && (
              <Keys id="f3-comp" label="Compounding" hint="banks use quarterly" value={s.comp} onChange={(v) => set({ comp: v })}
                options={COMPS.map((c) => ({ v: c.v, label: c.label }))} />
            )}
            <Keys id="f3-tax" label="Your income tax slab" hint="FD interest is taxed as income" value={s.tax} onChange={(v) => set({ tax: v })}
              options={SLABS.map((t) => ({ v: t, label: t === 0 ? "No tax" : `${t}%` }))} />
            <ResetButton onReset={fd.reset} dirty={fd.dirty} className={shell.reset} />
          </form>

          <div className={styles.side}>
            <Certificate fd={fd} motion={motion} />
            {view.tdsRows.length > 0 && (
              <p className={styles.tds}>
                <b aria-hidden>TDS</b>
                <span>
                  Interest in {view.tdsRows.length > 3 ? view.tdsRows.slice(0, 3).join(", ") + " and more" : view.tdsRows.join(", ")} is over {inr(view.limit)}, so
                  the bank will likely deduct 10% TDS. You can claim it back when you file your return, or submit Form {s.senior ? "15H" : "15G"} if
                  your total income is under the taxable limit.
                </span>
              </p>
            )}
            <Stairs rows={rows} cum={cum} principal={s.amt} loaded={loaded} />
          </div>
        </div>
      </section>

      {/* ---------- a tear-off calendar of the years ---------- */}
      <Calendar rows={rows} cum={cum} motion={motion} on={theme === "3d"} sectionRef={cal}
        loaded={loaded} end={res.end} headline={headline} interest={res.interest} />

      {/* ---------- the fine print, on a turning carousel ---------- */}
      <Carousel />
    </div>
  );
}

/* ====================================================================== */

/** The hourglass. Pure decoration; scroll sets --fall (how much sand has run through). */
function Hourglass({ top, bottom }: { top: string; bottom: string }) {
  return (
    <div className={styles.glassWrap} aria-hidden>
      <div className={styles.glass}>
        {[0, 1, 2].map((i) => <span key={i} className={styles.post} style={vars({ "--i": i })} />)}
        <span className={`${styles.cap} ${styles.capT}`} />
        <div className={`${styles.bulb} ${styles.bulbT}`}>
          <i className={styles.sandT} />
          <em>{top}</em>
        </div>
        <i className={styles.stream} />
        <div className={`${styles.bulb} ${styles.bulbB}`}>
          <i className={styles.sandB} />
          <em>{bottom}</em>
        </div>
        <span className={`${styles.cap} ${styles.capB}`} />
      </div>
      <span className={styles.shadow} />
    </div>
  );
}

/** A split-flap counter: type a number, or nudge it up and down. */
function Flap({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className={styles.flap}>
      <button type="button" className={styles.flapBtn} aria-label={`One more ${label.replace(/s$/, "")}`}
        disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>▲</button>
      <div className={styles.flapFace}>
        <input id={id} type="number" inputMode="numeric" min={0} max={max} value={value}
          onChange={(e) => onChange(Math.max(0, Math.min(max, Math.round(+e.target.value || 0))))} />
        <span key={value} className={styles.flapFx} aria-hidden />
      </div>
      <label htmlFor={id}>{label}</label>
      <button type="button" className={styles.flapBtn} aria-label={`One less ${label.replace(/s$/, "")}`}
        disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 1))}>▼</button>
    </div>
  );
}

/** A radio group drawn as keyboard keys that press down. */
function Keys<T extends string | number>({ id, label, hint, value, options, onChange }: {
  id: string; label: string; hint?: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  const at = Math.max(0, options.findIndex((o) => o.v === value));
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const ni = (at + d + options.length) % options.length;
    onChange(options[ni].v);
    e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[ni]?.focus();
  };
  return (
    <div className={styles.field}>
      <span className={styles.lab} id={id}>{label}{hint && <> <span className={styles.hint}>{hint}</span></>}</span>
      <div className={styles.keys} role="radiogroup" aria-labelledby={id} onKeyDown={key}>
        {options.map((o) => (
          <button key={String(o.v)} type="button" role="radio" aria-checked={o.v === value} tabIndex={o.v === value ? 0 : -1}
            className={styles.key} onClick={() => onChange(o.v)}><span>{o.label}</span></button>
        ))}
      </div>
    </div>
  );
}

/** The result as a deposit certificate: it tilts toward the pointer and turns over for the details. */
function Certificate({ fd, motion }: { fd: ReturnType<typeof useFd>; motion: boolean }) {
  const { s, view, res, cum, loaded, pPct } = fd;
  const [flip, setFlip] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  const tilt = (e: RPointerEvent<HTMLDivElement>) => {
    const el = wrap.current;
    if (!el || !motion || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--tx", `${(x * 12).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${(-y * 10).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const rest = () => {
    const el = wrap.current;
    if (!el) return;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
  };

  return (
    <div ref={wrap} className={styles.certWrap} onPointerMove={tilt} onPointerLeave={rest}>
      <div className={styles.cert}>
       <div className={styles.flipper} data-flip={flip || undefined}>
        <div className={styles.front} inert={flip}>
          <span className={styles.glare} aria-hidden />
          <header className={styles.certHead}>
            <span><b>Nidhi</b> · Fixed deposit</span>
            <span className={styles.stamp}>Estimate</span>
          </header>
          <div aria-live="polite">
            <p className={styles.k}>{cum ? "Maturity value" : "Total interest paid out"}</p>
            <p className={styles.certNum}>{inr(cum ? res.mat : res.interest)}</p>
            {view.err ? <p className={styles.err}>{view.err}</p> : (
              <p className={styles.dates}>
                {loaded ? <>{fmtDate(res.start)} → <b>{fmtDate(res.end)}</b> · {res.days.toLocaleString("en-IN")} days</> : " "}
              </p>
            )}
          </div>
          <div className={styles.certFoot}>
            <dl className={styles.certRow}>
              <div><dt>Principal</dt><dd>{short(s.amt)}</dd></div>
              <div><dt>Interest</dt><dd>{short(res.interest)}</dd></div>
              <div><dt>Rate</dt><dd>{res.rate.toFixed(2)}%</dd></div>
            </dl>
            <div className={styles.seal} style={vars({ "--p": `${pPct}%` })} role="img"
              aria-label={`Principal ${pPct.toFixed(0)}%, interest ${(100 - pPct).toFixed(0)}%`}>
              <span>{s.amt ? "+" + ((res.interest / s.amt) * 100).toFixed(1) + "%" : "–"}</span>
            </div>
          </div>
          <button type="button" className={styles.turn} onClick={() => setFlip(true)}>Turn over for the details <span aria-hidden>↻</span></button>
        </div>

        <div className={styles.back} inert={!flip}>
          <p className={styles.k}>The details</p>
          <dl className={styles.backList}>
            <div><dt>Principal</dt><dd>{inr(s.amt)}</dd></div>
            <div><dt>Interest earned</dt><dd>{inr(res.interest)}</dd></div>
            {!cum && <div><dt>Each {PAY_WORD[s.payout as Exclude<Payout, "cum">]}</dt><dd>{inr(res.perPayout)}</dd></div>}
            <div><dt>Rate applied</dt><dd>{res.rate.toFixed(2)}%</dd></div>
            {cum && <div><dt>Effective yield</dt><dd>{(res.yieldPa * 100).toFixed(2)}% a year</dd></div>}
            {s.tax > 0 && <div><dt>Interest after tax</dt><dd>{inr(view.afterTax)}</dd></div>}
          </dl>
          {res.simple && !view.err && <p className={styles.note}>Under 6 months, so this is simple interest with no compounding.</p>}
          <button type="button" className={styles.turn} onClick={() => setFlip(false)}>Turn back <span aria-hidden>↺</span></button>
        </div>
       </div>
      </div>
    </div>
  );
}

/** Each year as a step: the deposit as a constant base, the interest so far climbing in gold. */
function Stairs({ rows, cum, principal, loaded }: { rows: FdRow[]; cum: boolean; principal: number; loaded: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [seen, setSeen] = useState(false);
  const [sel, setSel] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  const n = rows.length;
  const i = Math.min(sel ?? n - 1, n - 1);
  // interest so far (cumulative FD) or that year's payout
  const gold = rows.reduce<number[]>((a, r) => { a.push(cum ? (a[a.length - 1] ?? 0) + r.interest : r.interest); return a; }, []);
  const top = Math.max(1, ...gold);
  const sw = w ? clamp(Math.floor((w * 0.62) / n), 14, 84) : 40;
  const r = rows[i];

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    const k = clamp(to, 0, n - 1);
    setSel(k);
    row.current?.querySelectorAll<HTMLButtonElement>("button")[k]?.focus();
  };

  return (
    <div className={styles.stairs}>
      <div ref={box} className={styles.sStage} style={vars({ "--sw": `${sw}px` })}>
        <div className={styles.sScene} data-in={seen || undefined}>
          <span className={styles.sFloor} aria-hidden />
          <div ref={row} className={styles.sRow} role="group" onKeyDown={key}
            aria-label={`${cum ? "Interest added so far" : "Interest paid"} in each year. Use the arrow keys to move between years.`}>
            {rows.map((o, k) => (
              <button key={o.label} type="button" className={styles.stepBtn} data-on={k === i || undefined}
                tabIndex={k === i ? 0 : -1} aria-pressed={k === i}
                aria-label={`${o.label}: interest ${inr(o.interest)}, balance ${inr(cum ? o.close : principal)}`}
                onClick={() => setSel(k)} style={vars({ "--k": k })}>
                <span className={styles.sCol}>
                  <span className={`${styles.block} ${styles.base}`} style={vars({ "--hh": 26 })}>
                    <i>{sw >= 22 && <small>{k + 1}</small>}</i><i />
                  </span>
                  <span className={`${styles.block} ${styles.goldB}`} style={vars({ "--hh": (gold[k] / top) * 74 })}><i /><i /></span>
                  <i className={styles.sCap} />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.sKey}>
        <span><i data-c="base" /> Your deposit</span>
        <span><i data-c="gold" /> {cum ? "Interest so far" : "Interest paid that year"}</span>
      </div>
      <p className={styles.pick} aria-live="polite">
        {r && <><b>{r.label}</b>{loaded ? ` · until ${fmtDate(r.to)}` : ""} · {cum ? "interest added" : "paid out"} {inr(r.interest)} · balance {inr(cum ? r.close : principal)}</>}
      </p>
    </div>
  );
}

/** A pinned tear-off calendar: one page per year peels away as you scroll. */
function Calendar({ rows, cum, motion, on, sectionRef, loaded, end, headline, interest }: {
  rows: FdRow[]; cum: boolean; motion: boolean; on: boolean; sectionRef: React.RefObject<HTMLElement | null>;
  loaded: boolean; end: Date; headline: number; interest: number;
}) {
  const pages = useRef<(HTMLElement | null)[]>([]);
  const [cur, setCur] = useState(0);
  const n = rows.length;
  const at = Math.min(cur, n);

  useEffect(() => {
    if (!on || !motion) return;
    let raf = 0, f = -1, shown = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const sec = sectionRef.current;
      if (!sec) return;
      const vh = window.innerHeight;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const target = clamp(-r.top / Math.max(1, r.height - vh)) * n;
      const nf = f < 0 ? target : f + (target - f) * 0.16;
      if (Math.abs(nf - f) < 0.0005) return;
      f = nf;
      pages.current.forEach((el, i) => {
        if (!el) return;
        const t = clamp(f - i);
        // the page lifts toward you from the binding, curls up and is gone
        el.style.transform = `translateZ(${(-i * 1.5 + t * 40).toFixed(1)}px) translateY(${(-t * 40).toFixed(1)}px) rotateX(${(t * 100).toFixed(2)}deg) rotateZ(${((i % 2 ? 1 : -1) * t * 8).toFixed(2)}deg)`;
        el.style.opacity = String(clamp((1 - t) / 0.45));
        el.style.visibility = t >= 1 ? "hidden" : "visible";
      });
      const idx = Math.min(n, Math.floor(f + 0.001));
      if (idx !== shown) { shown = idx; setCur(idx); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, motion, n, sectionRef]);

  const go = (i: number) => {
    const sec = sectionRef.current;
    if (!sec || !motion) return;
    const k = clamp(i, 0, n);
    const top = window.scrollY + sec.getBoundingClientRect().top;
    // land just after page k-1 has gone, so page k is on top
    window.scrollTo({ top: top + ((k + 0.02) / Math.max(1, n)) * (sec.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return (
    <>
      <section ref={sectionRef} className={styles.cal} aria-labelledby="f3-cal-h"
        style={{ height: `calc(100svh + ${Math.min(n, 20) * 42}vh)` }}>
        <div className={styles.calPin}>
          <div className={styles.calHead}>
            <div>
              <p className={styles.kicker}>Year by year</p>
              <h2 id="f3-cal-h">Tear off the years.</h2>
            </div>
            <p className={styles.calNow}>{at < n ? <>{rows[at]?.label} <span>of {n}</span></> : "Matured"}</p>
          </div>

          <div className={styles.padWrap} aria-hidden>
            <div className={styles.pad}>
              <div className={styles.binding}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
              <div className={styles.sheets}>
                <article className={`${styles.sheet} ${styles.final}`} style={{ transform: `translateZ(${(-n * 1.5).toFixed(1)}px)` }}>
                  <header><span>Maturity</span><small>{loaded ? fmtDate(end) : ""}</small></header>
                  <p className={styles.sheetBig}>{inr(headline)}</p>
                  <p className={styles.sheetK}>{cum ? "comes back to you" : "paid out in all"}</p>
                  <p className={styles.sheetNote}>Your deposit returns with {inr(interest)} of interest earned.</p>
                </article>
                {rows.map((r, i) => (
                  <article key={r.label} ref={(el) => { pages.current[i] = el; }} className={styles.sheet}
                    style={{ transform: `translateZ(${(-i * 1.5).toFixed(1)}px)` }}>
                    <header><span>{r.label}</span><small>{i + 1} / {n}</small></header>
                    <p className={styles.sheetBig}>{inr(r.interest)}</p>
                    <p className={styles.sheetK}>{cum ? "interest added" : "interest paid out"}</p>
                    <p className={styles.sheetDate}>{loaded ? `until ${fmtDate(r.to)}` : " "}</p>
                    <dl>
                      <div><dt>Opening</dt><dd>{inr(r.open)}</dd></div>
                      <div><dt>Closing</dt><dd>{inr(r.close)}</dd></div>
                    </dl>
                  </article>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.calNav}>
            <button type="button" onClick={() => go(at - 1)} disabled={at <= 0} aria-label="Previous year">‹</button>
            <div className={styles.marks} aria-hidden>
              {rows.map((r, i) => <span key={r.label} data-on={i < at || undefined} onClick={() => go(i)} />)}
            </div>
            <button type="button" onClick={() => go(at + 1)} disabled={at >= n} aria-label="Next year">›</button>
          </div>
        </div>
      </section>

      <details className={styles.table}>
        <summary>See every year as a table</summary>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Until</th><th>Opening</th><th>{cum ? "Interest added" : "Interest paid"}</th><th>Closing</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.label}>
                  <td>{o.label}</td><td>{loaded ? fmtDate(o.to) : ""}</td><td>{inr(o.open)}</td><td>{inr(o.interest)}</td><td>{inr(o.close)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

/** The fine print on a turning 3D carousel. */
function Carousel() {
  const [turn, setTurn] = useState(0);
  const n = NOTES.length;
  const i = ((turn % n) + n) % n;
  const goTo = (k: number) => {
    // take the short way round
    let d = k - i;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    setTurn((t) => t + d);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") { e.preventDefault(); setTurn((t) => t + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); setTurn((t) => t - 1); }
  };

  return (
    <section className={styles.notes} aria-labelledby="f3-notes-h">
      <div className={styles.head}>
        <p className={styles.kicker}>Good to know</p>
        <h2 id="f3-notes-h">Before you lock it in.</h2>
      </div>
      <div className={styles.carousel} aria-roledescription="carousel" onKeyDown={key}>
        <div className={styles.ringWrap}>
          <div className={styles.ring} style={vars({ "--turn": `${-turn * (360 / n)}deg`, "--n": n })}>
            {NOTES.map((nt, k) => (
              <article key={nt.t} className={styles.panel} style={vars({ "--i": k })} data-on={k === i || undefined}
                aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} onClick={() => goTo(k)}>
                <span className={styles.panelNo}>{String(k + 1).padStart(2, "0")}</span>
                <h3>{nt.t}</h3>
                <p>{nt.d}</p>
              </article>
            ))}
          </div>
        </div>
        <div className={styles.carNav}>
          <button type="button" onClick={() => setTurn((t) => t - 1)} aria-label="Previous note">‹</button>
          <div className={styles.dots}>
            {NOTES.map((nt, k) => (
              <button key={nt.t} type="button" aria-label={`Note ${k + 1}: ${nt.t}`} aria-current={k === i || undefined} onClick={() => goTo(k)} />
            ))}
          </div>
          <button type="button" onClick={() => setTurn((t) => t + 1)} aria-label="Next note">›</button>
        </div>
      </div>
      <p className={styles.fine}>
        This is an estimate. Banks differ in how they count days, round interest and handle the final broken period, so your
        bank&apos;s figure can be a few rupees off.
      </p>
    </section>
  );
}
