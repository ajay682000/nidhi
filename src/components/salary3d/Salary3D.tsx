"use client";

import {
  useEffect, useRef, useState, useSyncExternalStore,
  type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent,
} from "react";
import { stage } from "@/components/three/stage";
import { PCTS, signed, signedInr, useSalary } from "@/components/salary/useSalary";
import { useTheme } from "@/lib/theme";
import { inr, short } from "@/lib/ppf";
import styles from "./salary3d.module.css";
import ResetButton from "@/components/theme/ResetButton";
import shell from "@/components/three/shell3d.module.css";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rise = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const vars = (o: Record<string, string | number>) => o as CSSProperties;
/** A hike as a short label: +10%, +12.5%, −3%. */
const hikeLabel = (p: number) => (p < 0 ? "−" : "+") + (Math.round(Math.abs(p) * 10) / 10).toString() + "%";

const REDUCE = "(prefers-reduced-motion: reduce)";
const subMotion = (cb: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useMotion = () => useSyncExternalStore(subMotion, () => !window.matchMedia(REDUCE).matches, () => true);

const NOTES = [
  { t: "Hike % = (new − current) ÷ current × 100", d: "A raise from ₹10 L to ₹12 L is a 20% hike." },
  { t: "Compare like with like", d: "Use CTC against CTC, or in-hand against in-hand. A CTC hike doesn't raise your in-hand pay by the same %, because PF, tax and variable pay change too." },
  { t: "Fixed vs variable", d: "If part of the new offer is a bonus or variable pay, the guaranteed hike may be smaller than it looks." },
  { t: "Real hike", d: "It takes inflation off the top. A 6% raise with 5% inflation means you can buy about 1% more than before." },
];

type Sal = ReturnType<typeof useSalary>;

/**
 * Salary hike calculator for the 3D theme: its own UI, built to be handled.
 * The hike is a big extruded 3D figure you can fling round. Your salary is a pair
 * of 3D towers: pull the orange one up or down to set the hike, turn the scene by
 * dragging the floor, and watch whether you clear the inflation waterline. A glass
 * lift then rides five years up a building, and the fine print is a deck you swipe.
 * The maths and saved inputs come from useSalary, the same as every other theme.
 */
export default function Salary3D() {
  const theme = useTheme();
  const motion = useMotion();
  const sal = useSalary();
  const { s, set, res, per, down } = sal;

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const lab = useRef<HTMLElement>(null);
  const lift = useRef<HTMLElement>(null);

  // Hero choreography; also quiets the coin field over dense content.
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
          el.style.setProperty("--turn", rise(p, 0.05, 0.6).toFixed(4));
          el.style.setProperty("--push", rise(p, 0.55, 0.9).toFixed(4));
          const show = [1 - rise(p, 0.2, 0.34), rise(p, 0.42, 0.56)];
          steps.current.forEach((st, i) => {
            if (!st) return;
            const o = show[i];
            st.style.opacity = String(o);
            st.style.transform = `translate3d(0, ${(1 - o) * (i === 0 ? -36 : 36)}px, 0)`;
            st.style.filter = o > 0.98 ? "" : `blur(${(1 - o) * 7}px)`;
            st.style.visibility = o < 0.01 ? "hidden" : "visible";
          });
        }
      }
      let quiet = 0;
      for (const sec of [lab.current, lift.current]) {
        if (!sec) continue;
        const r = sec.getBoundingClientRect();
        if (r.top < vh * 0.55 && r.bottom > vh * 0.45) quiet = 1;
      }
      stage.quiet = quiet;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); stage.quiet = 0; };
  }, [theme, motion]);

  const toLab = () => lab.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  const pctMode = s.mode === "pct";

  return (
    <div className={`${styles.root} nd-3d-own`}>
      {/* ---------- the hike, as a 3D figure you can spin ---------- */}
      <section ref={hero} className={styles.hero} aria-labelledby="s3-title">
        <div ref={pin} className={styles.pin}>
          <Glyph text={res.valid ? hikeLabel(res.pct) : "+?%"} motion={motion} />

          <div ref={(el) => { steps.current[0] = el; }} className={`${styles.step} ${styles.s0}`}>
            <div>
              <p className={styles.eyebrow}><i /> Salary hike calculator</p>
              <h1 id="s3-title"><span>Your raise,</span><span className={styles.hot}>in your hands.</span></h1>
              <p className={styles.lede}>
                Know your hike percentage and want the new salary, or got an offer and want to know the hike?
                Work it out either way, then pull the numbers around yourself.
              </p>
              <div className={styles.ctas}>
                <button type="button" className={styles.primary} onClick={toLab}>Pull your own hike</button>
                <span className={styles.cue} aria-hidden><i /> Grab the number and spin it</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${styles.step} ${styles.s1}`}>
            <div>
              <p className={styles.kicker}>{res.valid ? `${signed(res.pct, 1)} on ${short(res.cur)} ${per}` : "Your hike"}</p>
              <p className={styles.heroNum}>{res.valid ? <>{short(res.cur)} <span aria-hidden>→</span><span className={styles.sr}> to </span> <em>{short(res.next)}</em></> : "–"}</p>
              <p className={styles.lede}>
                {res.valid
                  ? <>That is {signedInr(res.yearlyNext - res.yearlyCur)} a year. After {s.inflation}% inflation your real hike is {signed(res.realPct)}.</>
                  : "Enter your current salary to see the result."}
              </p>
              <button type="button" className={styles.secondary} onClick={toLab}>Pull your own hike <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- the lab: controls beside the towers you pull ---------- */}
      <section ref={lab} className={styles.labSec} aria-labelledby="s3-lab-h">
        <div className={styles.head}>
          <p className={styles.kicker}>The hike lab</p>
          <h2 id="s3-lab-h">Pull the tower. See the money.</h2>
        </div>

        <div className={styles.grid}>
          <form className={styles.console} onSubmit={(e) => e.preventDefault()} noValidate>
            <div className={styles.modes} role="group" aria-label="What do you know?">
              <button type="button" aria-pressed={pctMode} onClick={() => sal.switchMode("pct")}>
                <b>I know the hike %</b><span>Find my new salary</span>
              </button>
              <button type="button" aria-pressed={!pctMode} onClick={() => sal.switchMode("amt")}>
                <b>I know the new salary</b><span>Find my hike %</span>
              </button>
            </div>

            <div className={styles.field}>
              <span className={styles.lab} id="s3-per-l">Salary entered as</span>
              <div className={styles.seg} role="group" aria-labelledby="s3-per-l" data-right={s.period === "m" || undefined}>
                <span aria-hidden />
                <button type="button" aria-pressed={s.period === "y"} onClick={() => sal.switchPeriod("y")}>Yearly (CTC)</button>
                <button type="button" aria-pressed={s.period === "m"} onClick={() => sal.switchPeriod("m")}>Monthly</button>
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="s3-cur">Current salary <span className={styles.hint}>{per}</span></label>
              <div className={styles.money}>
                <span aria-hidden>₹</span>
                <input id="s3-cur" type="number" inputMode="numeric" min={0} step={1000} value={s.cur}
                  onChange={(e) => set({ cur: Math.max(0, +e.target.value || 0) })} />
              </div>
              <p className={styles.under}>{s.cur > 0 ? `${short(s.cur)} ${per}` : " "}</p>
            </div>

            {pctMode ? (
              <div className={styles.field}>
                <label className={styles.lab} htmlFor="s3-pct">Hike <span className={styles.hint}>%</span></label>
                <div className={styles.stepper}>
                  <button type="button" aria-label="Half a percent less" onClick={() => set({ pct: Math.max(-100, Math.round((s.pct - 0.5) * 2) / 2) })}>−</button>
                  <span className={styles.pctBox}>
                    <input id="s3-pct" type="number" inputMode="decimal" min={-100} max={1000} step={0.5} value={s.pct}
                      onChange={(e) => set({ pct: Math.max(-100, Math.min(1000, +e.target.value || 0)) })} />
                    <span aria-hidden>%</span>
                  </span>
                  <button type="button" aria-label="Half a percent more" onClick={() => set({ pct: Math.min(1000, Math.round((s.pct + 0.5) * 2) / 2) })}>+</button>
                </div>
                <div className={styles.chips}>
                  {PCTS.map((p) => (
                    <button key={p} type="button" aria-pressed={s.pct === p} onClick={() => set({ pct: p })}>{p}%</button>
                  ))}
                </div>
              </div>
            ) : (
              <div className={styles.field}>
                <label className={styles.lab} htmlFor="s3-next">New salary <span className={styles.hint}>{per}</span></label>
                <div className={styles.money}>
                  <span aria-hidden>₹</span>
                  <input id="s3-next" type="number" inputMode="numeric" min={0} step={1000} value={s.next}
                    onChange={(e) => set({ next: Math.max(0, +e.target.value || 0) })} />
                </div>
                <p className={styles.under}>{s.next > 0 ? `${short(s.next)} ${per}` : " "}</p>
              </div>
            )}

            <div className={styles.field}>
              <label className={styles.lab} htmlFor="s3-inf">Inflation <span className={styles.hint}>% a year, to see your real hike</span></label>
              <div className={styles.infRow}>
                <input type="range" min={0} max={15} step={0.5} aria-label="Inflation slider" value={Math.min(15, s.inflation)}
                  onChange={(e) => set({ inflation: +e.target.value })} style={vars({ "--t": Math.min(15, s.inflation) / 15 })} />
                <span className={styles.pctBox} data-small>
                  <input id="s3-inf" type="number" inputMode="decimal" min={0} max={30} step={0.5} value={s.inflation}
                    onChange={(e) => set({ inflation: Math.max(0, Math.min(30, +e.target.value || 0)) })} />
                  <span aria-hidden>%</span>
                </span>
              </div>
            </div>

            <p className={styles.tip}><i aria-hidden>↕</i> Or grab the orange tower and pull it up or down.</p>
            <ResetButton onReset={sal.reset} dirty={sal.dirty} className={shell.reset} />
          </form>

          <section className={styles.screen} aria-label="Result">
            <div className={styles.hud} aria-live="polite">
              {!res.valid ? (
                <p className={styles.empty}>Enter your current salary to see the result.</p>
              ) : (
                <>
                  <p className={styles.k}>{pctMode ? "Your new salary" : "Your hike"}</p>
                  <p className={styles.big}>{pctMode ? inr(res.next) : signed(res.pct)}</p>
                  <p className={styles.sub}>
                    {pctMode
                      ? <>{down ? "Down" : "Up"} {inr(Math.abs(res.inc))} {per} from {inr(res.cur)}</>
                      : <>{signedInr(res.inc)} {per}, from {inr(res.cur)} to {inr(res.next)}</>}
                  </p>
                </>
              )}
            </div>

            {res.valid && <Towers sal={sal} motion={motion} />}

            {res.valid && (
              <>
                <dl className={styles.stats}>
                  <div><dt>New yearly</dt><dd>{inr(res.yearlyNext)}</dd></div>
                  <div><dt>New monthly</dt><dd>{inr(res.yearlyNext / 12)}</dd></div>
                  <div><dt>Extra a year</dt><dd>{signedInr(res.yearlyNext - res.yearlyCur)}</dd></div>
                  <div><dt>Extra a month</dt><dd>{signedInr((res.yearlyNext - res.yearlyCur) / 12)}</dd></div>
                  <div data-wide><dt>Real hike after {s.inflation}% inflation</dt><dd data-neg={res.realPct < 0 || undefined}>{signed(res.realPct)}</dd></div>
                </dl>
                {res.realPct < 0 && (
                  <p className={styles.alert}>This hike is below inflation, so your buying power goes down. You&apos;d need at least {s.inflation}% just to stay even.</p>
                )}
              </>
            )}
          </section>
        </div>
      </section>

      {res.valid && res.pct > -100 && <Elevator sal={sal} on={theme === "3d"} motion={motion} sectionRef={lift} />}

      <Deck />
    </div>
  );
}

/* ====================================================================== */

/** The hike as an extruded 3D figure. Fling it to spin; it settles back facing you. */
function Glyph({ text, motion }: { text: string; motion: boolean }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node || !motion) return;
    let raf = 0, ry = -18, rx = 6, vy = 0, drag = false, lx = 0, ly = 0, mx = 0, my = 0;
    const down = (e: PointerEvent) => {
      drag = true; lx = e.clientX; ly = e.clientY; vy = 0;
      node.setPointerCapture(e.pointerId);
      node.dataset.drag = "";
    };
    const move = (e: PointerEvent) => {
      if (drag) {
        const dx = e.clientX - lx, dy = e.clientY - ly;
        lx = e.clientX; ly = e.clientY;
        ry += dx * 0.6; vy = dx * 0.6;
        rx = clamp(rx - dy * 0.4, -40, 40);
      } else {
        mx = e.clientX / window.innerWidth - 0.5;
        my = e.clientY / window.innerHeight - 0.5;
      }
    };
    const up = () => { drag = false; delete node.dataset.drag; };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (!drag) {
        if (Math.abs(vy) > 0.15) { ry += vy; vy *= 0.955; }
        else {
          // settle facing you, swaying a little toward the pointer
          const rest = Math.round(ry / 360) * 360 - 18 + Math.sin(t / 1600) * 10 + mx * 30;
          ry += (rest - ry) * 0.05;
          rx += (6 - my * 24 - rx) * 0.05;
        }
      }
      node.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      node.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    };
    node.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      node.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [motion]);

  return (
    <div className={styles.glyphWrap} aria-hidden>
      <div className={styles.glyphTurn}>
        <div ref={el} className={styles.glyph}>
          {Array.from({ length: 18 }, (_, i) => <span key={i} style={vars({ "--z": i })}>{text}</span>)}
        </div>
      </div>
      <span className={styles.glyphFloor} />
    </div>
  );
}

/** Two towers: now and new. Pull the new one to set the hike; drag the floor to turn the scene. */
function Towers({ sal, motion }: { sal: Sal; motion: boolean }) {
  const { s, set, res } = sal;
  const [orbit, setOrbit] = useState({ x: -14, y: -30 });
  const [frozen, setFrozen] = useState<number | null>(null);

  const infl = res.cur * (1 + s.inflation / 100);
  const live = Math.max(res.cur, res.next, infl) * 1.12 || 1;
  const top = frozen ?? live;
  const pct = (v: number) => clamp(v / top, 0, 1.6) * 100;
  const low = Math.min(res.cur, res.next), up = res.next >= res.cur;
  const below = res.next < infl;

  /** Write a new salary back as whatever the current mode needs. */
  const apply = (next: number) => {
    if (s.mode === "pct") set({ pct: clamp(Math.round(((next / res.cur) - 1) * 200) / 2, -100, 1000) });
    else { const step = s.period === "y" ? 1000 : 100; set({ next: Math.max(0, Math.round(next / step) * step) }); }
  };

  const pull = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    // a fixed, gentle rate (0.2% of today's salary a pixel) so small hikes are easy to set
    const y0 = e.clientY, n0 = res.next, perPx = res.cur * 0.002;
    setFrozen(top);
    e.currentTarget.focus();
    const mv = (ev: PointerEvent) => apply(Math.max(0, n0 + (y0 - ev.clientY) * perPx));
    const end = () => {
      setFrozen(null);
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowUp: 0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowLeft: -0.5, PageUp: 5, PageDown: -5 }[e.key];
    if (d == null) return;
    e.preventDefault();
    apply(res.cur * (1 + (Math.round(res.pct * 2) / 2 + d) / 100));
  };

  const orbitDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const x0 = e.clientX, y0 = e.clientY, o = orbit;
    const mv = (ev: PointerEvent) => setOrbit({ x: clamp(o.x - (ev.clientY - y0) * 0.15, -40, -4), y: clamp(o.y + (ev.clientX - x0) * 0.3, -62, 62) });
    const end = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return (
    <div className={styles.towersBox}>
      <div className={styles.stage} onPointerDown={orbitDown}>
        <div data-scene className={styles.scene} data-calm={!motion || undefined}
          style={vars({ "--rx": `${orbit.x}deg`, "--ry": `${orbit.y}deg` })}>
          <span className={styles.plane} aria-hidden />
          <div className={styles.water} style={vars({ "--h": pct(infl) })} data-below={below || undefined} aria-hidden>
            <i />
            <span className={styles.waterTag}>Inflation line · {short(infl)}</span>
          </div>
          <div className={styles.towers}>
            <div className={styles.tower} aria-hidden>
              <span className={styles.stack}>
                <Cube kind="now" h={pct(res.cur)} />
                <i className={styles.cap} data-k="now" />
                <span className={styles.tag}>Now<b>{short(res.cur)}</b></span>
              </span>
            </div>
            <div className={styles.tower} data-new data-pull={frozen != null || undefined} data-below={below || undefined}
              role="slider" tabIndex={0} aria-label="New salary. Drag up or down, or use the arrow keys."
              aria-valuemin={-100} aria-valuemax={1000} aria-valuenow={Math.round(res.pct * 10) / 10}
              aria-valuetext={`${signed(res.pct, 1)}, ${inr(res.next)} ${sal.per}`}
              onPointerDown={pull} onKeyDown={key}>
              <span className={styles.stack}>
                <Cube kind="base" h={pct(low)} />
                {up ? <Cube kind="gain" h={pct(res.next - res.cur)} /> : <Cube kind="loss" h={pct(res.cur - res.next)} />}
                <i className={styles.cap} data-k={up ? "gain" : "loss"}><em /></i>
                <span className={styles.tag} data-hot>New<b>{short(res.next)}</b><small>{signed(res.pct, 1)}{below ? " · under inflation" : ""}</small></span>
              </span>
            </div>
          </div>
        </div>
      </div>
      <p className={styles.howto}><span className={styles.waterKey} data-below={below || undefined}><i aria-hidden /> Inflation line {short(infl)}</span><span>↕ Pull the orange tower</span><span>↔ Drag the floor to turn</span></p>
    </div>
  );
}

function Cube({ kind, h }: { kind: "now" | "base" | "gain" | "loss"; h: number }) {
  return (
    <span className={styles.cube} data-k={kind} style={vars({ "--hh": h })}>
      <i /><i /><i /><i />
    </span>
  );
}

/** A glass lift rides up a building, one floor for each year of the same hike. */
function Elevator({ sal, on, motion, sectionRef }: { sal: Sal; on: boolean; motion: boolean; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { res } = sal;
  const building = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const floors = [{ year: 0, salary: res.yearlyCur, monthly: res.yearlyCur / 12 }, ...res.projection];
  const n = floors.length - 1;
  const fl = floors[Math.min(cur, n)];

  useEffect(() => {
    if (!on || !motion) return;
    let raf = 0, f = -1, shown = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const sec = sectionRef.current, b = building.current;
      if (!sec || !b) return;
      const vh = window.innerHeight;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const target = rise(clamp(-r.top / Math.max(1, r.height - vh)), 0.05, 0.92) * n;
      const nf = f < 0 ? target : f + (target - f) * 0.12;
      if (Math.abs(nf - f) < 0.0005) return;
      f = nf;
      b.style.setProperty("--f", f.toFixed(4));
      const idx = Math.round(f);
      if (idx !== shown) { shown = idx; setCur(idx); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, motion, n, sectionRef]);

  const go = (k: number) => {
    const sec = sectionRef.current;
    if (!sec || !motion) { setCur(k); return; }
    const top = window.scrollY + sec.getBoundingClientRect().top;
    const p = 0.05 + (k / n) * 0.87;
    window.scrollTo({ top: top + p * (sec.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return (
    <>
      <section ref={sectionRef} className={styles.lift} aria-labelledby="s3-lift-h">
        <div className={styles.liftPin}>
          <div className={styles.liftCopy}>
            <p className={styles.kicker}>If you get {signed(res.pct, 1).replace("+", "")} every year</p>
            <h2 id="s3-lift-h">Ride it up five years.</h2>
            <div className={styles.readout} aria-live="polite">
              <span>{fl.year === 0 ? "Today" : `After ${fl.year} ${fl.year === 1 ? "year" : "years"}`}</span>
              <b>{inr(fl.salary)}</b>
              <small>a year · {inr(fl.monthly)} a month{fl.year ? ` · ${(fl.salary / res.yearlyCur).toFixed(2)}× today` : ""}</small>
            </div>
            <div className={styles.buttons} role="group" aria-label="Go to a year">
              {floors.map((f, k) => (
                <button key={f.year} type="button" aria-pressed={k === cur} onClick={() => go(k)}
                  aria-label={k === 0 ? "Today" : `After ${k} ${k === 1 ? "year" : "years"}`}>{k === 0 ? "G" : k}</button>
              )).reverse()}
            </div>
          </div>

          <div className={styles.buildingWrap} aria-hidden>
            <div ref={building} className={styles.building} style={motion ? undefined : vars({ "--f": cur })}>
              <span className={styles.ground} />
              {floors.map((f, k) => (
                <div key={f.year} className={styles.floor} data-lit={k <= cur || undefined} data-at={k === cur || undefined} style={vars({ "--k": k })}>
                  <i><span>{k === 0 ? "Today" : `Year ${k}`}</span><b>{short(f.salary)}</b></i>
                  <i />
                  {k === n && <i className={styles.roof} />}
                </div>
              ))}
              <span className={styles.shaft} />
              <span className={styles.car}><b>{cur === 0 ? "G" : cur}</b></span>
            </div>
          </div>
        </div>
      </section>

      <details className={styles.table}>
        <summary>See the five years as a table</summary>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>After</th><th>Yearly</th><th>Monthly</th><th>vs today</th></tr></thead>
            <tbody>
              <tr><td>Today</td><td>{inr(res.yearlyCur)}</td><td>{inr(res.yearlyCur / 12)}</td><td>–</td></tr>
              {res.projection.map((p) => (
                <tr key={p.year}>
                  <td>{p.year} {p.year === 1 ? "year" : "years"}</td><td>{inr(p.salary)}</td><td>{inr(p.monthly)}</td><td>{(p.salary / res.yearlyCur).toFixed(2)}×</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

/** The fine print as a deck of cards: fling the top one away to see the next. */
function Deck() {
  const [top, setTop] = useState(0);
  const [dx, setDx] = useState(0);
  const [fly, setFly] = useState(0);
  const n = NOTES.length;

  const next = (dir = 1) => {
    if (fly) return;
    setFly(dir);
    window.setTimeout(() => { setTop((t) => (t + 1) % n); setFly(0); setDx(0); }, 380);
  };

  const down = (e: RPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || fly) return;
    const x0 = e.clientX;
    let d = 0;
    const mv = (ev: PointerEvent) => { d = ev.clientX - x0; setDx(d); };
    const end = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (Math.abs(d) > 90) next(Math.sign(d));
      else setDx(0);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return (
    <section className={styles.notes} aria-labelledby="s3-notes-h">
      <div className={styles.head}>
        <p className={styles.kicker}>Good to know</p>
        <h2 id="s3-notes-h">Read the fine print. Then fling it.</h2>
      </div>
      <div className={styles.deck}>
        {NOTES.map((nt, k) => {
          const pos = (k - top + n) % n;
          const front = pos === 0;
          return (
            <article key={nt.t} className={styles.card} aria-hidden={!front} data-front={front || undefined}
              data-fly={front && fly ? fly : undefined} data-drag={front && dx !== 0 && !fly ? "" : undefined}
              style={vars({ "--pos": pos, "--dx": front ? dx : 0, "--n": n })}
              onPointerDown={front ? down : undefined}>
              <span className={styles.cardNo}>{String(k + 1).padStart(2, "0")} <small>/ {String(n).padStart(2, "0")}</small></span>
              <h3>{nt.t}</h3>
              <p>{nt.d}</p>
              {front && <span className={styles.swipe} aria-hidden>← Swipe →</span>}
            </article>
          );
        })}
      </div>
      <div className={styles.deckNav}>
        <span>{top + 1} of {n}</span>
        <button type="button" className={styles.secondary} onClick={() => next(1)}>Next card <span aria-hidden>→</span></button>
      </div>
    </section>
  );
}
