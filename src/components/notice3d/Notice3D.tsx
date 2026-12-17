"use client";

import { useRef } from "react";
import { BASES, PRESETS, longDate, plural, useNotice } from "@/components/notice/useNotice";
import { fadeSteps, pinProgress, rise, useFrame, useMotion, useQuiet, vars } from "@/components/three/scroll3d";
import ResetButton from "@/components/theme/ResetButton";
import { addDays, daysBetween } from "@/lib/notice";
import { useTheme } from "@/lib/theme";
import { fmtDate, inr } from "@/lib/ppf";
import shell from "@/components/three/shell3d.module.css";
import styles from "./notice3d.module.css";

const NOTES = [
  { t: "Your contract decides", d: "Notice length, when it starts counting, and whether leave or a buyout is allowed all come from your offer letter and HR policy." },
  { t: "How buyout is priced", d: "Usually basic or gross monthly pay ÷ 30, times the days you don't serve. It comes out of your full and final, or your new employer pays it." },
  { t: "Leave against notice", d: "Often not allowed, or only with your manager's approval. Unused leave may be paid out instead." },
  { t: "Early release", d: "Without a buyout it's your employer's call. Ask early and get it in writing." },
  { t: "Full and final", d: "Usually settled within 30 to 45 days of your last day, with your relieving and experience letters." },
];

const MONTH = (d: Date) => d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const WEEKDAY = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "long" });

type N = ReturnType<typeof useNotice>;

/**
 * Notice period for the 3D theme: its own UI. A tear-off desk calendar flips its pages as you
 * scroll, counting down to your last working day. Then every day of the notice stands as a tile
 * on a tilted wall, coloured by work, leave and buyout. Maths and saved inputs come from useNotice.
 */
export default function Notice3D() {
  const theme = useTheme();
  const motion = useMotion();
  const n = useNotice();
  const { res, loaded } = n;
  const on = theme === "3d";

  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const dayEl = useRef<HTMLElement>(null);
  const monEl = useRef<HTMLElement>(null);
  const wdEl = useRef<HTMLElement>(null);
  const leftEl = useRef<HTMLSpanElement>(null);
  const desk = useRef<HTMLElement>(null);
  const wall = useRef<HTMLElement>(null);
  const shown = useRef(-1);

  const span = Math.max(0, res.serveDays - 1);
  const flips = Math.min(Math.max(span, 1), 16);

  useFrame(() => {
    const el = pin.current;
    if (!el) return;
    const p = pinProgress(hero.current);
    const y = rise(p, 0.14, 0.66);
    el.style.setProperty("--y", y.toFixed(4));
    el.style.setProperty("--flip", y >= 1 ? "0" : ((y * flips) % 1).toFixed(4));
    el.style.setProperty("--done", rise(p, 0.7, 0.84).toFixed(4));
    fadeSteps(steps.current, [1 - rise(p, 0.1, 0.2), rise(p, 0.16, 0.26) * (1 - rise(p, 0.7, 0.78)), rise(p, 0.8, 0.9)]);
    const k = Math.round(y * span);
    if (k !== shown.current) {
      shown.current = k;
      const d = res.serveDays > 0 ? addDays(res.start, k) : res.lwd;
      if (dayEl.current) dayEl.current.textContent = String(d.getDate());
      if (monEl.current) monEl.current.textContent = MONTH(d);
      if (wdEl.current) wdEl.current.textContent = WEEKDAY(d);
      if (leftEl.current) leftEl.current.textContent = plural(Math.max(0, res.serveDays - k), "day");
    }
  }, on && motion && loaded);
  useQuiet([desk, wall], on);

  const toDesk = () => desk.current?.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  // before the scroll moves it (or with reduced motion) the calendar shows the last day
  const shownDate = res.lwd;

  return (
    <div className={`${shell.root} ${styles.root} nd-3d-own`}>
      {/* ---------- the desk calendar ---------- */}
      <section ref={hero} className={shell.hero} aria-labelledby="np4-title">
        <div ref={pin} className={`${shell.pin} ${styles.pin}`} style={motion ? undefined : vars({ "--y": 1, "--flip": 0, "--done": 1 })}>
          <div className={styles.scene} aria-hidden>
            <div className={styles.cal}>
              <span className={styles.block} data-f="top" />
              <span className={styles.block} data-f="side" />
              <span className={styles.page}>
                <b className={styles.mon} ref={monEl}>{loaded ? MONTH(shownDate) : ""}</b>
                <b className={styles.day} ref={dayEl}>{loaded ? shownDate.getDate() : ""}</b>
                <b className={styles.wd} ref={wdEl}>{loaded ? WEEKDAY(shownDate) : ""}</b>
              </span>
              <span className={styles.sheet}><i /><i /><i /></span>
              <span className={styles.rings}><i /><i /><i /><i /></span>
            </div>
            <p className={styles.tag}><b>Last day</b> {loaded ? longDate(res.lwd) : ""}</p>
          </div>

          <div ref={(el) => { steps.current[0] = el; }} className={shell.step}>
            <div>
              <p className={shell.eyebrow}><i /> Notice period calculator</p>
              <h1 id="np4-title"><span>Your last day,</span><span className={shell.fx}>on the calendar.</span></h1>
              <p className={shell.lede}>From the day you resign to your last working day, with leave and a buyout to bring it forward, and what leaving early would cost.</p>
              <div className={shell.ctas}>
                <button type="button" className={shell.primary} onClick={toDesk}>Enter my dates</button>
                <span className={shell.cue} aria-hidden><i /> Scroll to tear the pages</span>
              </div>
            </div>
          </div>

          <div ref={(el) => { steps.current[1] = el; }} className={`${shell.step} ${shell.later}`} aria-hidden>
            <div>
              <p className={shell.kicker}>{plural(res.noticeDays, "day")} of notice{res.leave + res.buyout > 0 ? `, ${res.leave + res.buyout} of them off` : ""}</p>
              <p className={shell.count}><span ref={leftEl}>{plural(res.serveDays, "day")}</span></p>
              <p className={shell.lede}>left to work, one page at a time.</p>
            </div>
          </div>

          <div ref={(el) => { steps.current[2] = el; }} className={`${shell.step} ${shell.later}`}>
            <div>
              <p className={shell.kicker}>Your last working day</p>
              <p className={`${shell.heroNum} ${shell.fx}`}>{loaded ? fmtDate(res.lwd) : " "}</p>
              <p className={shell.lede}>{n.status || " "}</p>
              <button type="button" className={shell.secondary} onClick={toDesk}>Change my dates <span aria-hidden>↓</span></button>
            </div>
          </div>
        </div>
      </section>

      <section ref={desk} className={shell.sec} aria-labelledby="np4-desk-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Your resignation</p>
          <h2 id="np4-desk-h">Count down to the door.</h2>
        </div>
        <div className={shell.split}>
          <Controls n={n} />
          <Result n={n} />
        </div>
      </section>

      <section ref={wall} className={shell.sec} aria-labelledby="np4-wall-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Every day of your notice</p>
          <h2 id="np4-wall-h">One tile a day.</h2>
          <p className={shell.lede}>Weeks run left to right. Your last day stands tallest; days you take as leave or buy out are set apart.</p>
        </div>
        <Wall n={n} />
      </section>

      <section className={shell.sec} aria-labelledby="np4-notes-h">
        <div className={shell.head}>
          <p className={shell.kicker}>Good to know</p>
          <h2 id="np4-notes-h">Before you hand it in.</h2>
        </div>
        <div className={shell.notes}>
          {NOTES.map((x) => <article key={x.t} className={shell.note}><b>{x.t}</b><p>{x.d}</p></article>)}
        </div>
        <p className={shell.small}>An estimate to help you plan. Your HR team has the final word on your last day.</p>
      </section>
    </div>
  );
}

/* ====================================================================== */

function Controls({ n }: { n: N }) {
  const { s, set, res, resignValue, switchUnit, per } = n;
  const room = res.noticeDays - res.leave;
  const max = s.unit === "d" ? 365 : 12;
  return (
    <form className={`${shell.panel} ${shell.form}`} onSubmit={(e) => e.preventDefault()} noValidate>
      <div className={shell.field}>
        <label className={shell.lab} htmlFor="np4-resign">Resignation date</label>
        <input id="np4-resign" className={shell.date} type="date" value={resignValue} onChange={(e) => set({ resign: e.target.value })} />
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="np4-unit">Notice is in</span>
        <div className={shell.seg} role="group" aria-labelledby="np4-unit" data-right={s.unit === "m" || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={s.unit === "d"} onClick={() => switchUnit("d")}>Days</button>
          <button type="button" aria-pressed={s.unit === "m"} onClick={() => switchUnit("m")}>Months</button>
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="np4-n">Notice period</label>
        <span className={shell.unit}>
          <input id="np4-n" type="number" inputMode="numeric" min={0} max={max} value={s.n}
            onChange={(e) => set({ n: Math.max(0, Math.min(max, Math.round(+e.target.value || 0))) })} />
          <span aria-hidden>{s.unit === "d" ? "days" : s.n === 1 ? "month" : "months"}</span>
        </span>
        <div className={shell.chips}>
          {PRESETS[s.unit].map((p) => <button key={p} type="button" aria-pressed={s.n === p} onClick={() => set({ n: p })}>{plural(p, per)}</button>)}
        </div>
      </div>

      <div className={shell.field}>
        <span className={shell.lab} id="np4-start">Notice starts</span>
        <div className={shell.seg} role="group" aria-labelledby="np4-start" data-right={s.start === "same" || undefined}>
          <span aria-hidden />
          <button type="button" aria-pressed={s.start === "next"} onClick={() => set({ start: "next" })}>Day after</button>
          <button type="button" aria-pressed={s.start === "same"} onClick={() => set({ start: "same" })}>Same day</button>
        </div>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="np4-leave">Leave against notice <span className={shell.hint}>days</span></label>
        <span className={shell.unit}>
          <input id="np4-leave" type="number" inputMode="numeric" min={0} max={res.noticeDays} value={s.leave}
            onChange={(e) => set({ leave: Math.max(0, Math.round(+e.target.value || 0)) })} />
          <span aria-hidden>days</span>
        </span>
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="np4-buy">Days to buy out <span className={shell.hint}>{plural(res.buyout, "day")} of {room}</span></label>
        <input id="np4-buy" className={shell.range} type="range" min={0} max={Math.max(room, 1)} step={1} value={Math.min(res.buyout, room)}
          style={vars({ "--t": room ? Math.min(res.buyout, room) / room : 0 })}
          onChange={(e) => set({ buyout: +e.target.value })} />
      </div>

      <div className={shell.field}>
        <label className={shell.lab} htmlFor="np4-sal">Monthly salary for the buyout <span className={shell.hint}>basic or gross</span></label>
        <div className={shell.money}>
          <span aria-hidden>₹</span>
          <input id="np4-sal" type="number" inputMode="numeric" min={0} step={1000} value={s.salary}
            onChange={(e) => set({ salary: Math.max(0, +e.target.value || 0) })} />
        </div>
        <div className={shell.chips} role="group" aria-label="Daily rate is salary divided by">
          {BASES.map((b) => <button key={b} type="button" aria-pressed={s.basis === b} onClick={() => set({ basis: b })}>÷ {b} days</button>)}
        </div>
        <p className={shell.under}>{inr(res.daily)} a day.</p>
      </div>
      <ResetButton onReset={n.reset} dirty={n.dirty} className={shell.reset} />
    </form>
  );
}

function Result({ n }: { n: N }) {
  const { res, loaded, status } = n;
  if (!res.valid) return <section className={`${shell.panel} ${shell.sticky}`}><p className={shell.sub}>Enter your notice period to see your last working day.</p></section>;
  return (
    <section className={`${shell.panel} ${shell.sticky}`} aria-label="Result">
      <div aria-live="polite">
        <p className={shell.k}>Last working day</p>
        <p className={`${shell.big} ${shell.fx}`}>{loaded ? fmtDate(res.lwd) : " "}</p>
        <p className={shell.sub}>{loaded ? WEEKDAY(res.lwd) : ""}{status ? ` · ${status}` : ""}</p>
      </div>
      <div className={styles.bar} role="img" aria-label={`${plural(res.serveDays, "day")} to work, ${plural(res.leave, "day")} of leave, ${plural(res.buyout, "day")} bought out`}>
        {res.serveDays > 0 && <i data-k="serve" style={{ flexGrow: res.serveDays }} />}
        {res.leave > 0 && <i data-k="leave" style={{ flexGrow: res.leave }} />}
        {res.buyout > 0 && <i data-k="buy" style={{ flexGrow: res.buyout }} />}
      </div>
      <dl className={shell.stats}>
        <div><dt>Days to work</dt><dd>{plural(res.serveDays, "day")}</dd></div>
        <div><dt>Full notice ends</dt><dd>{loaded ? fmtDate(res.fullEnd) : "–"}</dd></div>
        <div><dt>Days saved</dt><dd data-pos={res.leave + res.buyout > 0 || undefined}>{plural(res.leave + res.buyout, "day")}</dd></div>
        <div><dt>Buyout cost</dt><dd data-neg={res.buyoutCost > 0 || undefined}>{inr(res.buyoutCost)}</dd></div>
        <div data-wide><dt>To leave the day you resign</dt><dd>{inr(res.fullBuyoutCost)}</dd></div>
      </dl>
      {res.weekend && loaded && (
        <p className={shell.warn} style={{ marginTop: 14 }}>Your last day is a {WEEKDAY(res.lwd)}. Many companies move it to the Friday before or the Monday after; check with HR.</p>
      )}
    </section>
  );
}

/** Every notice day as a tile, in weekday rows and week columns, on a tilted wall. */
function Wall({ n }: { n: N }) {
  const { res, today, loaded } = n;
  if (!res.valid || !loaded) return null;
  const lead = (res.start.getDay() + 6) % 7; // Monday-first rows
  const days = Array.from({ length: res.noticeDays }, (_, i) => {
    const d = addDays(res.start, i);
    const k = i < res.serveDays ? "serve" : i < res.serveDays + res.leave ? "leave" : "buy";
    return { i, d, k, last: i === res.serveDays - 1, now: daysBetween(today, d) === 0 };
  });
  const weeks = Math.ceil((lead + res.noticeDays) / 7);
  return (
    <div className={styles.wallWrap}>
      <div className={styles.wall} style={vars({ "--weeks": weeks })} role="img"
        aria-label={`${plural(res.noticeDays, "day")} from ${fmtDate(res.start)} to ${fmtDate(res.fullEnd)}; last working day ${fmtDate(res.lwd)}`}>
        {days.map((x) => (
          <i key={x.i} data-k={x.k} data-last={x.last || undefined} data-now={x.now || undefined}
            style={{ gridRow: ((lead + x.i) % 7) + 1, gridColumn: Math.floor((lead + x.i) / 7) + 1 }}
            title={`${longDate(x.d)}${x.last ? " · last working day" : ""}`}>
            {x.d.getDate() === 1 || x.i === 0 ? <small>{x.d.toLocaleDateString("en-IN", { month: "short" })}</small> : null}
          </i>
        ))}
      </div>
      <ul className={styles.key}>
        <li><i data-k="serve" /> Work</li>
        {res.leave > 0 && <li><i data-k="leave" /> Leave</li>}
        {res.buyout > 0 && <li><i data-k="buy" /> Bought out</li>}
        <li><i data-k="serve" data-last /> Last day</li>
        <li><i data-now /> Today</li>
      </ul>
    </div>
  );
}
