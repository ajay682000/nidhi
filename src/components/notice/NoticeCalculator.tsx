"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import ResetButton from "@/components/theme/ResetButton";
import { daysBetween } from "@/lib/notice";
import { fmtDate, inr } from "@/lib/ppf";
import { BASES, PRESETS, longDate, plural, useNotice } from "./useNotice";
import styles from "./notice.module.css";

export default function NoticeCalculator() {
  const { s, set, reset, dirty, today, loaded, res, resignValue, switchUnit, per, status } = useNotice();
  const room = res.noticeDays - res.leave; // most days you could buy out
  const span = Math.max(1, res.noticeDays);
  const todayAt = loaded ? Math.min(1, Math.max(0, daysBetween(res.start, today) / span)) : -1;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <h1>Notice period <span>calculator</span></h1>
          <p>Find your last working day from the date you resign, how leave and a buyout can bring it forward, and what leaving early would cost.</p>
        </div>
      </header>

      <div className={styles.wrap}>
        <div className={styles.tabs} role="tablist" aria-label="Notice period is in">
          <button type="button" role="tab" aria-selected={s.unit === "d"} onClick={() => switchUnit("d")}>
            <b>Notice in days</b><span>30, 60 or 90 days</span>
          </button>
          <button type="button" role="tab" aria-selected={s.unit === "m"} onClick={() => switchUnit("m")}>
            <b>Notice in months</b><span>1, 2 or 3 months</span>
          </button>
        </div>
      </div>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label className={styles.lab} htmlFor="np-resign">Resignation date <span className={styles.hint}>the day your employer accepts it</span></label>
            <input id="np-resign" className={styles.date} type="date" value={resignValue} onChange={(e) => set({ resign: e.target.value })} />
          </div>

          <div>
            <label className={styles.lab} htmlFor="np-n">Notice period <span className={styles.hint}>{s.unit === "d" ? "days" : "months"}, from your offer letter</span></label>
            <div className={styles.unit}>
              <input id="np-n" type="number" inputMode="numeric" min={0} max={s.unit === "d" ? 365 : 12} step={1} value={s.n}
                onChange={(e) => set({ n: Math.max(0, Math.min(s.unit === "d" ? 365 : 12, Math.round(+e.target.value || 0))) })} />
              <span>{s.unit === "d" ? "days" : s.n === 1 ? "month" : "months"}</span>
            </div>
            <div className={styles.chips}>
              {PRESETS[s.unit].map((p) => (
                <button key={p} type="button" aria-pressed={s.n === p} onClick={() => set({ n: p })}>{plural(p, per)}</button>
              ))}
            </div>
          </div>

          <div>
            <span className={styles.lab} id="np-start">Notice starts</span>
            <div className={styles.seg} role="group" aria-labelledby="np-start">
              <button type="button" aria-pressed={s.start === "next"} onClick={() => set({ start: "next" })}>The day after I resign</button>
              <button type="button" aria-pressed={s.start === "same"} onClick={() => set({ start: "same" })}>On the day I resign</button>
            </div>
            <p className={styles.under}>Your HR policy says which. It moves the last day by one.</p>
          </div>

          <div>
            <label className={styles.lab} htmlFor="np-leave">Leave set off against notice <span className={styles.hint}>days, if your company allows it</span></label>
            <div className={styles.unit}>
              <input id="np-leave" type="number" inputMode="numeric" min={0} max={res.noticeDays} value={s.leave}
                onChange={(e) => set({ leave: Math.max(0, Math.round(+e.target.value || 0)) })} />
              <span>days</span>
            </div>
          </div>

          <fieldset className={styles.box}>
            <legend>Notice buyout</legend>
            <div>
              <label className={styles.lab} htmlFor="np-buy">Days to buy out <span className={styles.hint}>up to {plural(room, "day")}</span></label>
              <div className={styles.inrow}>
                <input type="range" min={0} max={Math.max(room, 1)} step={1} aria-label="Days to buy out slider" value={Math.min(res.buyout, room)}
                  onChange={(e) => set({ buyout: +e.target.value })} />
                <div className={styles.unit} style={{ width: 120 }}>
                  <input id="np-buy" type="number" inputMode="numeric" min={0} max={room} value={s.buyout}
                    onChange={(e) => set({ buyout: Math.max(0, Math.round(+e.target.value || 0)) })} />
                  <span>days</span>
                </div>
              </div>
            </div>
            <div>
              <label className={styles.lab} htmlFor="np-sal">Monthly salary for the buyout <span className={styles.hint}>basic or gross, as your policy says</span></label>
              <div className={styles.money}>
                <span>₹</span>
                <input id="np-sal" type="number" inputMode="numeric" min={0} step={1000} value={s.salary}
                  onChange={(e) => set({ salary: Math.max(0, +e.target.value || 0) })} />
              </div>
            </div>
            <div>
              <span className={styles.lab} id="np-basis">Daily rate is salary ÷</span>
              <div className={styles.chips} role="group" aria-labelledby="np-basis" style={{ marginTop: 0 }}>
                {BASES.map((b) => <button key={b} type="button" aria-pressed={s.basis === b} onClick={() => set({ basis: b })}>{b} days</button>)}
              </div>
              <p className={styles.under}>{inr(res.daily)} a day.</p>
            </div>
          </fieldset>
          <ResetButton onReset={reset} dirty={dirty} />
        </form>

        <section className={styles.res} aria-live="polite">
          {!res.valid ? (
            <p className={styles.empty}>Enter your notice period to see your last working day.</p>
          ) : (
            <>
              <p className={styles.k}>Your last working day</p>
              <div className={styles.big}>{loaded ? fmtDate(res.lwd) : " "}</div>
              <p className={styles.sub}>{loaded ? res.lwd.toLocaleDateString("en-IN", { weekday: "long" }) : ""}{status ? ` · ${status}` : ""}</p>

              <div className={styles.track} role="img"
                aria-label={`${plural(res.serveDays, "day")} to work, ${plural(res.leave, "day")} of leave, ${plural(res.buyout, "day")} bought out`}>
                <div className={styles.bar}>
                  {res.serveDays > 0 && <i data-k="serve" style={{ flexGrow: res.serveDays }} />}
                  {res.leave > 0 && <i data-k="leave" style={{ flexGrow: res.leave }} />}
                  {res.buyout > 0 && <i data-k="buy" style={{ flexGrow: res.buyout }} />}
                </div>
                {todayAt >= 0 && todayAt <= 1 && res.served > 0 && res.served < res.noticeDays && (
                  <span className={styles.today} style={{ left: `${todayAt * 100}%` }}>Today</span>
                )}
                <div className={styles.ends}>
                  <span>{loaded ? fmtDate(res.start) : ""}<small>notice starts</small></span>
                  <span>{loaded ? fmtDate(res.fullEnd) : ""}<small>full notice ends</small></span>
                </div>
              </div>
              <ul className={styles.legend}>
                <li><i data-k="serve" /> Work <b>{plural(res.serveDays, "day")}</b></li>
                {res.leave > 0 && <li><i data-k="leave" /> Leave <b>{plural(res.leave, "day")}</b></li>}
                {res.buyout > 0 && <li><i data-k="buy" /> Bought out <b>{plural(res.buyout, "day")}</b></li>}
              </ul>

              <dl className={styles.grid}>
                <div><dt>Full notice</dt><dd>{plural(res.noticeDays, "day")}</dd></div>
                <div><dt>Full notice ends</dt><dd>{loaded ? longDate(res.fullEnd) : "–"}</dd></div>
                <div><dt>Days saved</dt><dd>{plural(res.leave + res.buyout, "day")}</dd></div>
                <div><dt>Buyout cost</dt><dd className={res.buyoutCost > 0 ? styles.neg : ""}>{inr(res.buyoutCost)}</dd></div>
                <div><dt>To leave the day you resign</dt><dd>{inr(res.fullBuyoutCost)} <small>to buy out {plural(res.noticeDays - res.leave, "day")}</small></dd></div>
              </dl>
              {res.weekend && loaded && (
                <p className={styles.alert}>Your last day falls on a {res.lwd.toLocaleDateString("en-IN", { weekday: "long" })}. Many companies move it to the Friday before, or the Monday after; check with HR.</p>
              )}
            </>
          )}
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Your contract decides.</b> The notice length, whether it counts from the day you resign, and whether leave or a buyout is allowed are all set by your offer letter and HR policy.</li>
          <li><b>Buyout</b> is usually worked out on your basic or gross monthly pay ÷ 30, times the days you don&apos;t serve. It&apos;s taken from your full and final settlement or paid by your new employer.</li>
          <li><b>Leave against notice</b> is often not allowed, or only with your manager&apos;s approval. Unused leave may be paid out instead.</li>
          <li><b>Early release</b> without a buyout is up to your employer; ask early and get it in writing.</li>
          <li><b>Full and final</b> settlement usually follows within 30 to 45 days of your last day, with your relieving and experience letters.</li>
        </ul>
      </section>
    </div>
  );
}
