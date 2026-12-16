"use client";

import { useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { plural, useGratuity } from "@/components/gratuity/useGratuity";
import { clamp, drag, fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import { useTheme } from "@/lib/theme";
import { fmtDate, inr, iso, short } from "@/lib/ppf";
import { GRATUITY_CAP, type EmpType, type Reason } from "@/lib/gratuity";
import shell from "@/components/three/shell3d.module.css";
import styles from "./gratuity3d.module.css";
import ResetButton from "@/components/theme/ResetButton";

const SPAN = 35 * 12; // the service ruler runs 35 years
const NOTES = [
  { t: "The formula", d: "Last monthly basic + DA × 15 ÷ 26 × years of service: 15 days' wages for each year, counting a month as 26 working days." },
  { t: "Rounding", d: "More than 6 months in your last year counts as a full year. 8 years 7 months is 9 years; 8 years 6 months is 8." },
  { t: "Five years, mostly", d: "You need 5 years of continuous service. Courts have generally accepted 4 years and 240 days. There's no minimum on death or disablement." },
  { t: "New labour codes", d: "From 21 November 2025, fixed-term staff get gratuity after 1 year, pro rata, and if allowances are over half your pay, wages are raised to 50% of pay." },
  { t: "Tax", d: "Fully tax-free for government employees. For others, up to ₹20 lakh in your lifetime is tax-free; anything above is taxed as salary." },
  { t: "Not covered by the law?", d: "Employers with fewer than 10 employees don't have to pay. If they do, the tax-free part is worked out at 15 ÷ 30 for each completed year." },
];

type G = ReturnType<typeof useGratuity>;

/**
 * Gratuity calculator for the 3D theme: its own UI. Scroll and your years of service
 * stack up as engraved slabs until a medal is struck with the amount. A month of 26 working
 * days lights up the 15 you're paid for each year, and a service ruler lets you drag your
 * leaving date to see eligibility and the amount move.
 * The maths and saved inputs come from useGratuity, the same as every other theme.
 */
export default function Gratuity3D() {
  const theme = useTheme();
  const motion = useMotion();
  const g = useGratuity();
  const { view, loaded } = g;
  const { res } = view;
  const on = theme === "3d";
  const n = Math.max(1, Math.min(40, Math.ceil(res.countedYears)));

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const yrEl = useRef<HTMLSpanElement>(null);
  const amtEl = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const ruler = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = 0.5 + rise(p, 0.12, 0.66) * (n - 0.5);
    el.style.setProperty("--y", y.toFixed(3));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const k = clamp(Math.ceil(y - 0.3), 1, n);
    if (k !== shown.current) {
      shown.current = k;
      if (yrEl.current) yrEl.current.textContent = String(k);
      if (amtEl.current) amtEl.current.textContent = inr(Math.min(GRATUITY_CAP, view.perYear * k));
    }
  }, on && motion);
  useQuiet([desk, ruler], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the years stack up ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="g3-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={vars({ "--n": n, ...(motion ? {} : { "--y": n, "--done": 1 }) })}>
          <div className={styles.towerWrap} aria-hidden>
            <div className={styles.tower}>
              {Array.from({ length: n }, (_, k) => (
                <span key={k} className={styles.slab} style={vars({ "--k": k })}><b>{k + 1}</b></span>
              ))}
            </div>
            <div className={styles.medal}>
              <span>{res.countedYears ? plural(Math.round(res.countedYears * 100) / 100, "year") : "Service"}</span>
              <b>{short(res.amount)}</b>
            </div>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Gratuity · new labour codes</p>
              <h1 id="g3-title"><span>Every year</span><span className={shell.fx}>you stay, counts.</span></h1>
              <p className={shell.lede}>The lump sum your employer owes you for long service: 15 days&apos; wages for every year you put in.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Work out mine</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to stack your years</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>15 days&apos; wages a year</p>
              <p className={shell.count}>Year <span ref={yrEl}>1</span></p>
              <p className={shell.lede}>Gratuity so far: <b ref={amtEl}>₹0</b>. Each slab is another {inr(view.perYear)} at your current pay.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>{res.eligible ? "Your gratuity" : "Not eligible yet"}</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{inr(res.amount)}</p>
              <p className={shell.lede}>{view.bad ? "The leaving date must be after the joining date." : res.why}</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change the details <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- desk ---------- */}
      <section ref={desk} className={shell.sec} aria-labelledby="g3-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your service</p>
          <h2 id="g3-desk-h">Fifteen out of twenty-six.</h2>
        </div>
        <div className={shell.split}>
          <Controls g={g} />
          <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
            <div aria-live="polite">
              <span className={styles.badge} data-ok={res.eligible || undefined}>{res.eligible ? "Eligible" : "Not eligible yet"}</span>
              <p className={shell.k}>Your gratuity</p>
              <p className={`${shell.big} ${shell.fx}`}>{inr(res.amount)}</p>
              <p className={shell.sub}>{view.bad ? "The leaving date must be after the joining date." : res.why}</p>
            </div>
            <Month g={g} />
            <dl className={shell.stats}>
              <div><dt>Service</dt><dd>{res.service.y}y {res.service.m}m {res.service.d}d</dd></div>
              <div><dt>Years counted</dt><dd>{g.s.type === "fixed" ? res.countedYears.toFixed(2) : res.countedYears}</dd></div>
              <div data-wide><dt>Wages used</dt><dd>{inr(res.wages)} a month{res.wageBumped ? " (50% of pay)" : ""}</dd></div>
            </dl>
            {res.capped && <p className={shell.notice}>Capped at the legal maximum of {short(GRATUITY_CAP)}. Employers may pay more.</p>}
            <Tax g={g} />
          </section>
        </div>
      </section>

      <Ruler g={g} sectionRef={ruler} />

      <section className={shell.sec} aria-labelledby="g3-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="g3-notes-h">The fine print.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>
          {loaded && !view.bad ? `Counting from ${fmtDate(g.join)} to ${fmtDate(g.leave)}. ` : ""}
          This is an estimate, not legal or tax advice. Your employer&apos;s policy and the notified rules decide the final amount.
        </p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ g }: { g: G }) {
  const { s, set, today, loaded, view } = g;
  const num = (v: string) => Math.max(0, +v || 0);
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="g3-basic">Last monthly basic + DA</label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="g3-basic" type="number" inputMode="numeric" min={0} step={1000} value={s.basic} onChange={(e) => set({ basic: num(e.target.value) })} />
        </div>
      </div>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="g3-gross">Total monthly pay <span className={shell.hint}>optional, for the 50% rule</span></label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="g3-gross" type="number" inputMode="numeric" min={0} step={1000} value={s.gross} onChange={(e) => set({ gross: num(e.target.value) })} />
        </div>
        <p className={shell.under}>
          {view.res.wageBumped
            ? `Basic + DA is under half your pay, so ${inr(view.res.wages)} (50% of pay) counts as wages.`
            : "If basic + DA is less than half your total pay, half your pay counts as wages."}
        </p>
      </div>

      <div className={styles.two}>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="g3-join">Joined on</label>
          <input id="g3-join" className={shell.date} type="date" value={s.join} onChange={(e) => set({ join: e.target.value })} />
        </div>
        <div className={shell.field}>
          <label className={shell.lab} htmlFor="g3-leave">Leaving on <span className={shell.hint}>or today</span></label>
          <input id="g3-leave" className={shell.date} type="date" value={s.leave || (loaded ? iso(today) : "")} onChange={(e) => set({ leave: e.target.value })} />
        </div>
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="g3-type">Type of job</span>
        <div className={shell.seg} role="group" aria-labelledby="g3-type" data-right={s.type === "fixed" || undefined}>
          <span aria-hidden />
          {([["permanent", "Permanent"], ["fixed", "Fixed-term"]] as [EmpType, string][]).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={s.type === v} onClick={() => set({ type: v })}>{l}</button>
          ))}
        </div>
      </div>
      <div className={shell.field}>
        <span className={shell.lab} id="g3-why">Reason for leaving</span>
        <div className={shell.seg} role="group" aria-labelledby="g3-why" data-right={s.reason === "death" || undefined}>
          <span aria-hidden />
          {([["leave", "Resign or retire"], ["death", "Death or disablement"]] as [Reason, string][]).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={s.reason === v} onClick={() => set({ reason: v })}>{l}</button>
          ))}
        </div>
      </div>
      <label className={shell.switch}>
        <input type="checkbox" checked={s.covered} onChange={(e) => set({ covered: e.target.checked })} />
        <i aria-hidden /> Employer has 10 or more employees
      </label>
      <label className={shell.switch}>
        <input type="checkbox" checked={s.govt} onChange={(e) => set({ govt: e.target.checked })} />
        <i aria-hidden /> Government employee <span className={shell.hint}>fully tax-free</span>
      </label>
      <ResetButton onReset={g.reset} dirty={g.dirty} className={shell.reset} />
    </form>
  );
}

/** A month of working days as tiles, with the 15 you're paid for each year lit up. */
function Month({ g }: { g: G }) {
  const { s, view } = g;
  const days = s.covered || s.type === "fixed" ? 26 : 30;
  return (
    <figure className={styles.month}>
      <div className={styles.tiles} role="img" aria-label={`15 of ${days} days lit: each year of service earns 15 days' wages`}>
        {Array.from({ length: days }, (_, k) => <i key={`${days}-${k}`} data-on={k < 15 || undefined} style={vars({ "--k": k })} />)}
      </div>
      <figcaption>
        <b>{inr(view.res.wages)} × 15 ÷ {days}</b> = {inr(view.perYear)} for each year
        {s.type === "fixed" ? ", pro rata" : ""}. A month counts as {days} working days{days === 30 ? " for employers outside the law" : ""}.
      </figcaption>
    </figure>
  );
}

function Tax({ g }: { g: G }) {
  const { s, set, view } = g;
  const { res } = view;
  const freePct = res.paid ? (res.exempt / res.paid) * 100 : 100;
  return (
    <div className={styles.tax}>
      <label className={shell.lab} htmlFor="g3-recv">Amount you actually got <span className={shell.hint}>optional, if different</span></label>
      <div className={shell.money}>
        <span aria-hidden>₹</span>
        <input id="g3-recv" type="number" inputMode="numeric" min={0} step={1000} value={s.received} onChange={(e) => set({ received: Math.max(0, +e.target.value || 0) })} />
      </div>
      <div className={styles.taxBar} aria-hidden><i style={{ width: freePct + "%" }} /></div>
      <dl className={styles.taxKey}>
        <div><dt>Tax-free</dt><dd>{inr(res.exempt)}</dd></div>
        <div><dt>Taxable</dt><dd data-neg={res.taxable > 0 || undefined}>{inr(res.taxable)}</dd></div>
      </dl>
    </div>
  );
}

/** A 35-year ruler from your joining date. Drag the flag to set your leaving date. */
function Ruler({ g, sectionRef }: { g: G; sectionRef: React.RefObject<HTMLElement | null> }) {
  const { s, set, join, view, loaded } = g;
  const { res } = view;
  const track = useRef<HTMLDivElement>(null);
  const months = clamp(res.service.y * 12 + res.service.m, 0, SPAN);
  const top = Math.max(1, ...view.miles.map((m) => m.amt));
  // 4 years 240 days, roughly 4 years 8 months; fixed-term staff need 1 year
  const gate = s.reason === "death" ? 0 : s.type === "fixed" ? 12 : 56;

  const setMonths = (k: number) => {
    const m = clamp(Math.round(k), 1, SPAN);
    set({ leave: iso(new Date(join.getFullYear(), join.getMonth() + m, join.getDate())) });
  };
  const fromX = (x: number) => {
    const r = track.current?.getBoundingClientRect();
    if (r) setMonths(((x - r.left) / r.width) * SPAN);
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    track.current?.focus({ preventScroll: true });
    const x0 = e.clientX;
    fromX(x0);
    drag(e, (dx) => fromX(x0 + dx));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 12, PageDown: -12 }[e.key];
    if (d == null) return;
    e.preventDefault();
    setMonths(months + d);
  };

  return (
    <section ref={sectionRef} className={shell.sec} aria-labelledby="g3-ruler-h">
      <div className={shell.head}>
        <p className={shell.kicker}>If you stay longer</p>
        <h2 id="g3-ruler-h">Slide your leaving day.</h2>
        <p>Your service as a ruler from the day you joined. Drag the flag along it: the towers show gratuity at 5, 10 and up to 30 years at today&apos;s wages, and a pay rise lifts every one of them.</p>
      </div>

      <div className={styles.rulerStage}>
        <div className={styles.rulerScene} onPointerDown={down}>
          <div className={styles.towers} aria-hidden>
            {view.miles.map((m) => (
              <span key={m.y} className={styles.mile} data-past={months >= m.y * 12 || undefined}
                style={vars({ "--x": (m.y * 12) / SPAN, "--h": m.amt / top })}>
                <b>{short(m.amt)}{m.capped ? " cap" : ""}</b>
              </span>
            ))}
          </div>
          <div ref={track} className={styles.track} role="slider" tabIndex={0} aria-label="Leaving date"
            aria-valuemin={1} aria-valuemax={SPAN} aria-valuenow={months}
            aria-valuetext={`${plural(res.service.y, "year")} ${plural(res.service.m, "month")} of service${loaded ? `, leaving ${fmtDate(g.leave)}` : ""}`}
            onKeyDown={key}
            style={vars({ "--gate": gate / SPAN, "--at": months / SPAN })}>
            <span className={styles.gate} aria-hidden />
            {Array.from({ length: 36 }, (_, y) => <i key={y} data-big={y % 5 === 0 || undefined} style={vars({ "--x": y / 35 })}>{y % 5 === 0 ? y : ""}</i>)}
            <span className={styles.flag} aria-hidden><b>{res.service.y}y {res.service.m}m</b></span>
          </div>
        </div>
        <p className={styles.dragHint}>↔ Drag the flag, or use the arrow keys (Page Up and Page Down move a year)</p>
      </div>

      <dl className={`${shell.stats} ${styles.rulerStats}`} aria-live="polite">
        <div><dt>Leaving</dt><dd>{loaded ? fmtDate(g.leave) : "–"}</dd></div>
        <div><dt>Years counted</dt><dd>{s.type === "fixed" ? res.countedYears.toFixed(2) : res.countedYears}</dd></div>
        <div><dt>Eligible?</dt><dd data-pos={res.eligible || undefined} data-neg={!res.eligible || undefined}>{res.eligible ? "Yes" : "Not yet"}</dd></div>
        <div><dt>Gratuity</dt><dd>{inr(res.amount)}</dd></div>
      </dl>
    </section>
  );
}
