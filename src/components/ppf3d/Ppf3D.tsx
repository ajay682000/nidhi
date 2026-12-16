"use client";

import {
  useEffect, useRef, useState, useSyncExternalStore,
  type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent,
} from "react";
import { stage } from "@/components/three/stage";
import { PRESETS, usePpf } from "@/components/ppf/usePpf";
import { useTheme } from "@/lib/theme";
import { MONTHS, fmtDate, inr, iso, parseDate, short, type Row } from "@/lib/ppf";
import styles from "./ppf3d.module.css";
import ResetButton from "@/components/theme/ResetButton";
import shell from "@/components/three/shell3d.module.css";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rise = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const vars = (o: Record<string, string | number>) => o as CSSProperties;
const TENURES = [15, 20, 25, 30, 35, 40, 45, 50];

/** Whether the visitor is fine with motion. On the server, assume they are. */
const REDUCE = "(prefers-reduced-motion: reduce)";
const subMotion = (cb: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useMotion = () => useSyncExternalStore(subMotion, () => !window.matchMedia(REDUCE).matches, () => true);

const FACTS = [
  { big: "7.1%", k: "Current rate", d: "For October–December 2026. It has stayed at 7.1% since April 2020. The rate for January–March 2027 is due around 31 December." },
  { big: "₹1.5 L", k: "Yearly limit", d: "At least ₹500 and at most ₹1,50,000 in a financial year, in up to 12 deposits." },
  { big: "5th", k: "Deposit by", d: "Interest for a month is paid on the lowest balance between the 5th and the month's end, so a lump sum by 5 April earns the most." },
  { big: "EEE", k: "Tax", d: "Deposits qualify for Section 80C under the old regime, and the interest and maturity amount are tax-free." },
  { big: "+5 yrs", k: "Extensions", d: "After 15 years you can extend in 5-year blocks, with or without fresh deposits." },
];

/**
 * PPF calculator for the 3D theme: its own UI, not a restyle of the shared one.
 * A vault door unlocks and swings open as you scroll and the camera moves through
 * it to your maturity value. Below that is a control room of rotary dials beside
 * a vault floor of 3D pillars, one for each year, that you can turn by dragging.
 * Then a cover-flow ledger walks through the years. The maths and saved inputs
 * come from usePpf, the same as every other theme.
 */
export default function Ppf3D() {
  const theme = useTheme();
  const motion = useMotion();
  const ppf = usePpf();
  const { s, view, rows, inv, mat, set, setExtra, dated } = ppf;

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLElement>(null);
  const ledger = useRef<HTMLElement>(null);

  // The vault scene, driven by scroll. It also quiets the coin field over dense content.
  useEffect(() => {
    if (theme !== "3d") return;
    let raf = 0, last = -1, phase = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const vh = window.innerHeight;
      const h = hero.current, el = pin.current;
      if (h && el && motion) {
        const r = h.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        if (Math.abs(p - last) > 0.0005) {
          last = p;
          el.style.setProperty("--wheel", rise(p, 0, 0.3).toFixed(4));
          el.style.setProperty("--unbolt", rise(p, 0.18, 0.32).toFixed(4));
          el.style.setProperty("--open", rise(p, 0.3, 0.62).toFixed(4));
          el.style.setProperty("--dolly", rise(p, 0.55, 0.95).toFixed(4));
          el.style.setProperty("--intro", (1 - rise(p, 0.06, 0.2)).toFixed(4));
          el.style.setProperty("--reveal", rise(p, 0.6, 0.78).toFixed(4));
          const ph = p < 0.2 ? 0 : p < 0.6 ? 1 : 2;
          if (ph !== phase) { phase = ph; el.dataset.phase = String(ph); }
        }
      }
      let quiet = 0;
      for (const sec of [room.current, ledger.current]) {
        if (!sec) continue;
        const r = sec.getBoundingClientRect();
        if (r.top < vh * 0.55 && r.bottom > vh * 0.45) quiet = 1;
      }
      stage.quiet = quiet;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); stage.quiet = 0; };
  }, [theme, motion]);

  const toRoom = () => room.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  const yearsLabel = view.md && ppf.od ? `on ${fmtDate(view.md)}` : `after ${s.yrs} years`;
  const tenureMode = s.matMode === "tenure";

  return (
    <div className={`${styles.root} nd-3d-own`}>
      {/* ---------- the vault: unlocks, swings open, and the camera moves inside ---------- */}
      <section ref={hero} className={styles.hero} aria-labelledby="p3-title">
        <div ref={pin} className={styles.pin} data-phase="0">
          <Vault />

          <div className={styles.intro}>
            <p className={styles.eyebrow}><i /> PPF calculator · 15-year lock-in</p>
            <h1 id="p3-title"><span>Lock it away.</span><span className={styles.gold}>Let the years do the work.</span></h1>
            <p className={styles.lede}>
              See what your Public Provident Fund grows to. Interest is worked out monthly on the balance and
              credited every 31 March, the way the scheme actually does it.
            </p>
            <div className={styles.ctas}>
              <button type="button" className={styles.primary} onClick={toRoom}>Set your numbers</button>
              <span className={styles.cue} aria-hidden><i /> Scroll to unlock</span>
            </div>
          </div>

          <div className={styles.reveal}>
            <p className={styles.kicker}>Inside the vault, {yearsLabel}</p>
            <p className={styles.revealNum}>{inr(mat)}</p>
            <p className={styles.revealSub}>You put in {short(inv)}. Tax-free interest adds the other {short(mat - inv)}.</p>
            <button type="button" className={styles.ghost} onClick={toRoom}>Turn the dials <span aria-hidden>↓</span></button>
          </div>
        </div>
      </section>

      {/* ---------- the control room: dials on the left, the vault floor on the right ---------- */}
      <section ref={room} id="p3-room" className={styles.room} aria-labelledby="p3-room-h">
        <div className={styles.head}>
          <p className={styles.kicker}>The control room</p>
          <h2 id="p3-room-h">Turn the dials.</h2>
        </div>

        <div className={styles.grid}>
          <form className={styles.deck} onSubmit={(e) => e.preventDefault()} noValidate>
            <div className={styles.field}>
              <span className={styles.lab} id="p3-mode-l">How often you deposit</span>
              <Rocker labelledBy="p3-mode-l" value={s.mode} onChange={ppf.switchMode}
                options={[{ id: "y", label: "Once a year" }, { id: "m", label: "Every month" }]} />
            </div>

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="p3-amt">
                {s.mode === "y" ? "Yearly deposit" : "Monthly deposit"}{" "}
                <span className={styles.hint}>{s.mode === "y" ? "₹500 to ₹1,50,000" : "up to ₹12,500"}</span>
              </label>
              <div className={styles.amount}>
                <span aria-hidden>₹</span>
                <input id="p3-amt" type="number" inputMode="numeric" min={0} step={500} value={s.amt}
                  onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
              </div>
              <div className={styles.stacks} role="group" aria-label="Quick amounts">
                {PRESETS[s.mode].map((v) => {
                  const n = Math.max(1, Math.round((v / PRESETS[s.mode][0]) * 8));
                  return (
                    <button key={v} type="button" aria-pressed={s.amt === v} onClick={() => set({ amt: v })}>
                      <span className={styles.coins} aria-hidden>
                        {Array.from({ length: n }, (_, i) => <i key={i} style={vars({ "--i": i })} />)}
                      </span>
                      <b>{short(v)}</b>
                      <small>{s.mode === "m" ? "a month" : "a year"}</small>
                    </button>
                  );
                })}
              </div>
              {view.warn && <p className={styles.warn}>{view.warn}</p>}
            </div>

            <div className={styles.dials}>
              <Knob value={s.rate} onChange={ppf.setRate} />
              {tenureMode ? (
                <TenureDial value={s.yrs} onChange={ppf.setYrs} />
              ) : (
                <div className={styles.dialBox}>
                  <span className={styles.lab}>Tenure</span>
                  <p className={styles.dialNote}>Set by the maturity date you entered.</p>
                  <button type="button" className={styles.link} onClick={() => ppf.setMatMode("tenure")}>Use a tenure instead</button>
                </div>
              )}
            </div>

            <label className={styles.switch} data-off={!view.extOn || undefined}>
              <input type="checkbox" role="switch" checked={s.ext} disabled={!view.extOn}
                onChange={(e) => set({ ext: e.target.checked })} />
              <span className={styles.track} aria-hidden><i /></span>
              <span>Keep depositing during extensions{!view.extOn && <small> · only after year 15</small>}</span>
            </label>

            <details className={styles.drawer} open={!!s.open || s.extras.length > 0 || !tenureMode || undefined}>
              <summary>
                <span className={styles.drawerT}>Dates and top-ups</span>
                <small>{s.open && parseDate(s.open) ? `Opened ${fmtDate(parseDate(s.open)!)}` : "Optional"}{s.extras.length ? ` · ${s.extras.length} extra` : ""}</small>
                <i aria-hidden />
              </summary>
              <div className={styles.drawerBody}>
                <div className={styles.field}>
                  <label className={styles.lab} htmlFor="p3-od">Opening date <span className={styles.hint}>optional</span></label>
                  <div className={styles.inrow}>
                    <input id="p3-od" type="date" value={s.open} onChange={(e) => ppf.setOpen(e.target.value)} />
                    <button type="button" className={styles.small} onClick={() => ppf.setOpen("")} aria-label="Clear opening date">Clear</button>
                  </div>
                </div>

                <div className={styles.field}>
                  <span className={styles.lab} id="p3-mm-l">Maturity date</span>
                  <Rocker labelledBy="p3-mm-l" value={s.matMode} onChange={ppf.setMatMode}
                    options={[{ id: "tenure", label: "From tenure" }, { id: "manual", label: "Enter date" }]} />
                  <input id="p3-md" type="date" aria-labelledby="p3-mm-l" readOnly={tenureMode} className={styles.mdate}
                    value={tenureMode ? (view.md ? iso(view.md) : "") : s.mat}
                    onChange={(e) => { if (!tenureMode) set({ mat: e.target.value }); }} />
                  <p className={`${styles.hint} ${view.bad ? styles.bad : ""}`}>{view.hint}</p>
                </div>

                <div className={styles.field}>
                  <span className={styles.lab}>Extra deposits <span className={styles.hint}>one-time top-ups on top of the regular amount</span></span>
                  {s.extras.map((e) => (
                    <div key={e.id} className={styles.extra}>
                      <div className={`${styles.exRow} ${dated ? "" : styles.ym}`}>
                        {dated ? (
                          <input type="date" aria-label="Date of extra deposit" value={e.d || ""}
                            onChange={(ev) => setExtra(e.id, { d: ev.target.value })} />
                        ) : (
                          <>
                            <input type="number" inputMode="numeric" min={1} max={50} aria-label="Year number" value={+e.y || 1}
                              onChange={(ev) => setExtra(e.id, { y: +ev.target.value || 0 })} />
                            <select aria-label="Month" value={+e.m || 0} onChange={(ev) => setExtra(e.id, { m: +ev.target.value })}>
                              {MONTHS.map((n, i) => <option key={n} value={i}>{n}</option>)}
                            </select>
                          </>
                        )}
                        <div className={styles.money}>
                          <span aria-hidden>₹</span>
                          <input type="number" inputMode="numeric" min={0} step={500} aria-label="Extra amount" value={+e.amt || 0}
                            onChange={(ev) => setExtra(e.id, { amt: +ev.target.value || 0 })} />
                        </div>
                        <button type="button" className={styles.del} aria-label="Remove extra deposit" onClick={() => ppf.removeExtra(e.id)}>×</button>
                      </div>
                      <p className={`${styles.hint} ${view.exStatus[e.id]?.bad ? styles.bad : ""}`}>
                        {view.exStatus[e.id]?.t || (dated ? "" : `Year ${+e.y || 1}`)}
                      </p>
                    </div>
                  ))}
                  <button type="button" className={styles.add} onClick={ppf.addExtra}>+ Add extra deposit</button>
                </div>

                <p className={styles.hint}>Deposits are assumed to be made by the 5th, so they earn interest for that month.</p>
              </div>
            </details>
            <ResetButton onReset={ppf.reset} dirty={ppf.dirty} className={shell.reset} />
          </form>

          <section className={styles.floorPanel} aria-label="Result">
            <div className={styles.result} aria-live="polite">
              <p className={styles.kicker}>{view.head}</p>
              <p className={styles.bigNum}>{inr(mat)}</p>
              <dl className={styles.tiles}>
                <div><dt>You invest</dt><dd>{short(inv)}</dd></div>
                <div data-k="int"><dt>Interest earned</dt><dd>{short(mat - inv)}</dd></div>
                <div><dt>Money multiplied</dt><dd>{inv ? (mat / inv).toFixed(2) + "×" : "–"}</dd></div>
              </dl>
            </div>
            <Floor bars={ppf.bars} rows={rows} picked={ppf.picked} setPicked={ppf.setPicked} />
          </section>
        </div>
      </section>

      {/* ---------- the ledger: a cover-flow of every year ---------- */}
      <Ledger rows={rows} motion={motion} on={theme === "3d"} sectionRef={ledger} />

      <section className={styles.facts} aria-labelledby="p3-facts-h">
        <div className={styles.head}>
          <p className={styles.kicker}>Good to know</p>
          <h2 id="p3-facts-h">The rules of the vault.</h2>
        </div>
        <ul className={styles.factGrid}>
          {FACTS.map((f, i) => <Fact key={f.k} {...f} i={i} />)}
        </ul>
        <p className={styles.fine}>
          This is an estimate. The government reviews the rate every quarter, so the real maturity amount can differ.
          Without an opening date it counts one deposit a year for each year of tenure. With an opening date it works month
          by month: the account matures on 1 April after 15 full financial years following the year you open it, a deposit
          made after the 5th earns nothing for that month, and interest is credited every 31 March and on the maturity date.
        </p>
      </section>
    </div>
  );
}

/* ====================================================================== */

/** The vault door, frame and the gold glowing inside. Pure decoration; scroll sets its CSS variables. */
function Vault() {
  return (
    <div className={styles.vaultWrap} aria-hidden>
      <div className={styles.vault}>
        <div className={styles.wall}>
          <span className={styles.rivets} />
          <div className={styles.inside}>
            <span className={styles.glow} />
            <span className={styles.pile}>
              {[46, 70, 100, 82, 58, 36].map((h, i) => <i key={i} style={vars({ "--h": h, "--i": i })} />)}
            </span>
          </div>
        </div>
        <div className={styles.door}>
          {Array.from({ length: 6 }, (_, i) => <i key={i} className={styles.slab} style={vars({ "--z": i + 1 })} />)}
          <div className={styles.face}>
            <span className={styles.ticks} />
            {Array.from({ length: 12 }, (_, i) => <span key={i} className={styles.bolt} style={vars({ "--a": `${i * 30}deg` })} />)}
            <div className={styles.wheel}>
              {[0, 60, 120].map((a) => <i key={a} style={vars({ "--r": `${a}deg` })} />)}
              <b>₹</b>
            </div>
          </div>
          <span className={styles.hinge} />
          <span className={styles.hinge} />
        </div>
      </div>
    </div>
  );
}

/** A physical two-way rocker: a raised cap slides under the chosen side. */
function Rocker<T extends string>({ value, onChange, options, labelledBy }: {
  value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; labelledBy: string;
}) {
  return (
    <div className={styles.rocker} role="group" aria-labelledby={labelledBy} data-right={value === options[1].id || undefined}>
      <span className={styles.rockerCap} aria-hidden />
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

/** A rotary knob for the interest rate: drag it, or use the arrow keys. */
function Knob({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const drag = useRef<{ x: number; y: number; v: number } | null>(null);
  const t = clamp((value - 5) / 5);
  const snap = (v: number) => +clamp(Math.round(v * 20) / 20, 5, 10).toFixed(2);

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    drag.current = { x: e.clientX, y: e.clientY, v: value };
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    onChange(snap(d.v + ((d.y - e.clientY) + (e.clientX - d.x)) * 0.02));
  };
  const up = () => { drag.current = null; };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.5, PageDown: -0.5 }[e.key];
    if (step) { e.preventDefault(); onChange(snap(value + step)); }
    else if (e.key === "Home") { e.preventDefault(); onChange(5); }
    else if (e.key === "End") { e.preventDefault(); onChange(10); }
  };

  return (
    <div className={styles.dialBox}>
      <span className={styles.lab} id="p3-rate-l">Interest rate</span>
      <div className={styles.knobWell} style={vars({ "--t": t, "--ang": `${-135 + t * 270}deg` })}>
        <span className={styles.arc} aria-hidden />
        <div className={styles.knob} role="slider" tabIndex={0} aria-labelledby="p3-rate-l"
          aria-valuemin={5} aria-valuemax={10} aria-valuenow={value} aria-valuetext={`${value}% a year`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
          <span className={styles.knobTop}><i /></span>
        </div>
      </div>
      <div className={styles.readout}>
        <input type="number" inputMode="decimal" step={0.05} min={1} max={15} value={value}
          aria-label="Interest rate, % a year" onChange={(e) => onChange(+e.target.value)} />
        <span>% a year</span>
      </div>
    </div>
  );
}

/** Tenure as a vault combination dial: it turns to bring your choice under the pointer. */
function TenureDial({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const at = Math.max(0, TENURES.indexOf(value));
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const ni = (at + d + TENURES.length) % TENURES.length;
    onChange(TENURES[ni]);
    e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[ni]?.focus();
  };
  return (
    <div className={styles.dialBox}>
      <span className={styles.lab} id="p3-yrs-l">Tenure</span>
      <div className={styles.combo} style={vars({ "--turn": `${-at * 45}deg` })}>
        <span className={styles.comboPointer} aria-hidden />
        <div className={styles.comboRing} role="radiogroup" aria-labelledby="p3-yrs-l" onKeyDown={key}>
          {TENURES.map((y, k) => (
            <span key={y} className={styles.notchPos} style={vars({ "--a": `${k * 45}deg` })}>
              <button type="button" role="radio" aria-checked={y === value} aria-label={`${y} years`}
                tabIndex={y === value ? 0 : -1} className={styles.notch} onClick={() => onChange(y)}>{y}</button>
            </span>
          ))}
        </div>
        <div className={styles.comboHub} aria-hidden><b>{value}</b><small>years</small></div>
      </div>
      <p className={styles.dialNote}>15, then 5-year extensions</p>
    </div>
  );
}

/** The vault floor: one 3D pillar per year (deposits below, interest on top). Drag to turn it. */
function Floor({ bars, rows, picked, setPicked }: {
  bars: { label: string; int: number; dep: number }[]; rows: Row[];
  picked: number | null; setPicked: (i: number | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [seen, setSeen] = useState(false);
  const [orbit, setOrbit] = useState({ x: -16, y: -30 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  const n = bars.length;
  const bw = w ? clamp(Math.floor((w * 0.8) / (n * 1.45)), 4, 30) : 18;
  const sel = picked ?? n - 1;
  const r = rows[sel];

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, ox: orbit.x, oy: orbit.y, moved: false };
    moved.current = false;
    const mv = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = ev.clientX - d.x, dy = ev.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 5) return;
      d.moved = moved.current = true;
      setOrbit({ x: clamp(d.ox - dy * 0.15, -40, -6), y: clamp(d.oy + dx * 0.25, -62, -4) });
    };
    const upFn = () => {
      drag.current = null;
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", upFn);
      window.removeEventListener("pointercancel", upFn);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", upFn);
    window.addEventListener("pointercancel", upFn);
  };

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowRight: sel + 1, ArrowLeft: sel - 1, Home: 0, End: n - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    const i = clamp(to, 0, n - 1);
    setPicked(i);
    row.current?.querySelectorAll<HTMLButtonElement>("button")[i]?.focus();
  };

  return (
    <div className={styles.floor}>
      <div ref={box} className={styles.stage} onPointerDown={down} style={vars({ "--w": `${bw}px` })}>
        <div className={styles.scene} data-in={seen || undefined}
          style={vars({ "--rx": `${orbit.x}deg`, "--ry": `${orbit.y}deg` })}>
          <div className={styles.sway}>
            <span className={styles.plane} aria-hidden />
            <div ref={row} className={styles.row} role="group" onKeyDown={key}
              aria-label="Balance at the end of each year. Use the arrow keys to move between years.">
              {bars.map((b, i) => (
                <button key={b.label} type="button" className={styles.pillar}
                  data-on={i === sel || undefined} data-ext={rows[i]?.ext || undefined}
                  tabIndex={i === sel ? 0 : -1} aria-pressed={i === sel}
                  aria-label={`${b.label}: balance ${inr(rows[i]?.bal ?? 0)}`}
                  onClick={() => { if (!moved.current) setPicked(i); }}
                  style={vars({ "--k": i, "--n": n })}>
                  <span className={styles.col} data-top={b.int > 0.2 ? "int" : "dep"}>
                    <span className={`${styles.cube} ${styles.dep}`} style={vars({ "--hh": b.dep })}><i /><i /></span>
                    <span className={`${styles.cube} ${styles.int}`} style={vars({ "--hh": b.int })}><i /><i /></span>
                    <i className={styles.cap} />
                    {i === sel && <span className={styles.flag} aria-hidden>{short(rows[i]?.bal ?? 0)}</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className={styles.axis}>
        <span>{rows[0]?.label}</span>
        <span className={styles.legend}><i data-c="dep" /> Deposits <i data-c="int" /> Interest · drag to turn</span>
        <span>{rows[n - 1]?.label}</span>
      </div>
      <p className={styles.pick} aria-live="polite">
        {r ? <><b>{r.label}{r.ext ? " · extension" : ""}</b> balance {inr(r.bal)} · paid in {inr(r.yd)} · interest {inr(r.interest)}</> : null}
      </p>
    </div>
  );
}

/** A pinned cover-flow of every year's ledger, scrubbed by scroll. */
function Ledger({ rows, motion, on, sectionRef }: {
  rows: Row[]; motion: boolean; on: boolean; sectionRef: React.RefObject<HTMLElement | null>;
}) {
  const cards = useRef<(HTMLElement | null)[]>([]);
  const [cur, setCur] = useState(0);
  const n = rows.length;
  const show = Math.min(cur, n - 1);

  useEffect(() => {
    if (!on || !motion) return;
    let raf = 0, f = -1, shown = -1, lastW = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const sec = sectionRef.current;
      if (!sec) return;
      const vh = window.innerHeight, vw = window.innerWidth;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const target = p * Math.max(0, n - 1);
      const nf = f < 0 ? target : f + (target - f) * 0.14;
      if (Math.abs(nf - f) < 0.0005 && vw === lastW) return;
      f = nf; lastW = vw;
      const w1 = Math.min(320, vw * 0.34), w2 = Math.min(120, vw * 0.12);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - f, ad = Math.abs(d), sg = Math.sign(d);
        if (ad > 7) { el.style.visibility = "hidden"; return; }
        const x = sg * (Math.min(ad, 1) * w1 + Math.max(0, ad - 1) * w2);
        el.style.visibility = "visible";
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${(-Math.min(ad, 6) * 130).toFixed(1)}px) rotateY(${(-clamp(d, -1, 1) * 50).toFixed(2)}deg)`;
        el.style.opacity = String(clamp(1 - Math.max(0, ad - 3) * 0.3));
        el.style.zIndex = String(1000 - Math.round(ad * 10));
      });
      const idx = Math.round(f);
      if (idx !== shown) { shown = idx; setCur(idx); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, motion, n, sectionRef]);

  const go = (i: number) => {
    const sec = sectionRef.current;
    if (!sec) return;
    const k = clamp(i, 0, n - 1);
    if (!motion) { cards.current[k]?.scrollIntoView({ inline: "center", block: "nearest" }); setCur(k); return; }
    const top = window.scrollY + sec.getBoundingClientRect().top;
    window.scrollTo({ top: top + (k / Math.max(1, n - 1)) * (sec.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  // deposits paid in so far, at the end of each year
  const deps = rows.reduce<number[]>((a, r) => { a.push((a[a.length - 1] ?? 0) + r.yd); return a; }, []);

  return (
    <>
      <section ref={sectionRef} className={styles.ledger} aria-labelledby="p3-ledger-h"
        style={{ height: `calc(100svh + ${Math.min(n, 30) * 14}vh)` }}>
        <div className={styles.lPin}>
          <div className={styles.lHead}>
            <p className={styles.kicker}>Year by year</p>
            <h2 id="p3-ledger-h">Walk the ledger.</h2>
            <p className={styles.lNow}>
              <span>{rows[show]?.label}</span> <b>{inr(rows[show]?.bal ?? 0)}</b>
            </p>
          </div>

          <div className={styles.cards} aria-hidden>
            {rows.map((r, i) => {
              const depShare = r.bal ? clamp(Math.min(deps[i], r.bal) / r.bal) * 100 : 0;
              return (
                <article key={r.label} ref={(el) => { cards.current[i] = el; }} className={styles.card}
                  data-on={i === show || undefined} data-ext={r.ext || undefined}>
                  <header>
                    <span>{r.label}</span>
                    {r.ext ? <em>Extension</em> : <small>Year {i + 1} of {n}</small>}
                  </header>
                  <p className={styles.cardNum}>{inr(r.bal)}</p>
                  <p className={styles.cardK}>closing balance</p>
                  <span className={styles.cardBar}><i style={{ width: `${depShare}%` }} /></span>
                  <dl>
                    <div><dt>Opening</dt><dd>{inr(r.open)}</dd></div>
                    <div><dt>Deposited</dt><dd>{inr(r.yd)}</dd></div>
                    <div><dt>Interest</dt><dd>+{inr(r.interest)}</dd></div>
                  </dl>
                </article>
              );
            })}
          </div>

          <div className={styles.scrub}>
            <button type="button" onClick={() => go(show - 1)} disabled={show <= 0} aria-label="Previous year">‹</button>
            <div className={styles.marks} aria-hidden>
              {rows.map((r, i) => <span key={r.label} data-on={i <= show || undefined} data-ext={r.ext || undefined} onClick={() => go(i)} />)}
            </div>
            <button type="button" onClick={() => go(show + 1)} disabled={show >= n - 1} aria-label="Next year">›</button>
          </div>
        </div>
      </section>

      <details className={styles.table}>
        <summary>See every year as a table</summary>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Opening</th><th>Deposited</th><th>Interest</th><th>Closing</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.label} data-ext={o.ext || undefined}>
                  <td>{o.label}{o.ext && <small> ext</small>}</td><td>{inr(o.open)}</td><td>{inr(o.yd)}</td><td>{inr(o.interest)}</td><td>{inr(o.bal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

/** A tile that flips over in 3D to explain one rule. */
function Fact({ big, k, d, i }: { big: string; k: string; d: string; i: number }) {
  const [flip, setFlip] = useState(false);
  return (
    <li style={vars({ "--i": i })}>
      <button type="button" className={styles.fact} aria-pressed={flip} data-flip={flip || undefined} onClick={() => setFlip((f) => !f)}>
        <span className={styles.front}>
          <b>{big}</b>
          <span>{k}</span>
          <small aria-hidden>Tap to turn over</small>
        </span>
        <span className={styles.back}>
          <span>{k}</span>
          <span className={styles.backText}>{d}</span>
        </span>
      </button>
    </li>
  );
}
