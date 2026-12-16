"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./ppf.module.css";
import {
  DEFAULTS, MONTHS, YEARLY_LIMIT, calcDates, calcSimple, fmtDate, fyLabel, fyStartOf,
  inr, iso, parseDate, short, span, stdMaturity,
  type Extra, type Inputs,
} from "@/lib/ppf";

const KEY = "ppf-calc-v1";
const PRESETS = { y: [150000, 100000, 50000, 12000], m: [12500, 10000, 5000, 1000] };

export default function PpfCalculator() {
  const [s, setS] = useState<Inputs>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  // Restore saved inputs after hydration, then keep them saved.
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage after hydration
      if (v) setS({ ...DEFAULTS, ...v, extras: Array.isArray(v.extras) ? v.extras : [] });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<Inputs>) => { setS((p) => ({ ...p, ...patch })); setPicked(null); };
  const setExtra = (id: string, patch: Partial<Extra>) =>
    set({ extras: s.extras.map((e) => (e.id === id ? { ...e, ...patch } : e)) });

  const od = parseDate(s.open);
  const dated = !!od;

  const view = useMemo(() => {
    let md: Date | null = null, hint = "", bad = false;
    if (s.matMode === "tenure") {
      if (od) { md = stdMaturity(od, s.yrs); hint = `Worked out from the opening date and a ${s.yrs}-year tenure.`; }
      else hint = "Add an opening date to see the maturity date.";
    } else {
      md = parseDate(s.mat);
      if (!od) { hint = "Add an opening date to calculate up to this date."; bad = true; md = null; }
      else if (!md) { hint = "Pick the maturity date."; bad = true; }
      else if (md <= od) { hint = "Maturity must be after the opening date."; bad = true; md = null; }
      else {
        const base = stdMaturity(od, 15);
        if (md < base) { hint = `Earlier than the normal maturity of ${fmtDate(base)}. Closing early has conditions and may cost 1% interest.`; bad = true; }
        else {
          const ok = Array.from({ length: 8 }, (_, i) => +stdMaturity(od, 15 + 5 * i)).includes(+md);
          hint = ok ? "Matches a standard PPF maturity date." : `Standard dates are ${fmtDate(base)}, then every 5 years after.`;
        }
      }
    }
    const res = od && md ? calcDates(s, od, md) : calcSimple(s);
    const head = od && md ? `Maturity value on ${fmtDate(md)} · ${span(od, md)}` : `Maturity value after ${s.yrs} years`;
    const extOn = od && md ? md > stdMaturity(od, 15) : s.yrs > 15;

    const exStatus: Record<string, { t: string; bad: boolean }> = {};
    for (const e of s.extras) {
      let t = "", b = false;
      if (od && md) {
        const xd = parseDate(e.d);
        if (!xd) { t = "Pick a date."; b = true; }
        else if (xd < od || xd >= md) { t = "Outside the account period, not counted."; b = true; }
        else if (!s.ext && xd >= stdMaturity(od, 15)) { t = "Not counted: no deposits during this extension."; b = true; }
        else t = fyLabel(fyStartOf(xd)) + (xd.getDate() > 5 ? " · after the 5th, so no interest for that month" : "");
      } else {
        if (+e.y < 1 || +e.y > s.yrs) { t = "Outside the tenure, not counted."; b = true; }
        else if (+e.y > 15 && !s.ext) { t = "Not counted: no deposits during this extension."; b = true; }
      }
      exStatus[e.id] = { t, bad: b };
    }

    const yearly = s.mode === "y" ? s.amt : s.amt * 12;
    const over = res.rows.filter((o) => o.yd > YEARLY_LIMIT).map((o) => o.label);
    let warn = "";
    if (over.length)
      warn = `Over the ₹1,50,000 yearly limit in ${over.length > 3 ? over.slice(0, 3).join(", ") + " and " + (over.length - 3) + " more" : over.join(", ")}. The excess earns no interest, so the real figure will be lower.`;
    else if (yearly < 500 && yearly > 0) warn = "The minimum is ₹500 a year.";

    return { md, hint, bad, res, head, extOn, exStatus, warn };
  }, [s, od]);

  const { rows, inv, mat } = view.res;

  const switchMode = (mode: "y" | "m") => {
    if (mode === s.mode) return;
    set({ mode, amt: mode === "y" ? Math.min(YEARLY_LIMIT, s.amt * 12) : Math.round(s.amt / 12) });
  };
  const setOpen = (v: string) => {
    const nod = parseDate(v);
    // give date-less extras a matching date once an opening date exists
    const extras = nod
      ? s.extras.map((e) => (e.d ? e : { ...e, d: iso(new Date(fyStartOf(nod) + (+e.y || 1) - 1, 3 + (+e.m || 0), 1)) }))
      : s.extras;
    set({ open: v, extras });
  };
  const setMatMode = (matMode: "tenure" | "manual") => {
    if (matMode === "manual" && !s.mat && od) set({ matMode, mat: iso(stdMaturity(od, s.yrs)) });
    else set({ matMode });
  };
  const setYrs = (v: number) => {
    const n = Math.round(v / 5) * 5;
    if (n >= 15 && n <= 50) set({ yrs: n });
  };
  const setRate = (v: number) => { if (v > 0 && v <= 15) set({ rate: v }); };
  const addExtra = () =>
    set({
      extras: [...s.extras, {
        id: Date.now().toString(36),
        y: Math.min(5, s.yrs), m: 0,
        d: od ? iso(new Date(fyStartOf(od) + 5, 3, 1)) : "",
        amt: 50000,
      }],
    });

  const pickedRow = picked != null ? rows[picked] : null;
  // bar heights: total balance, split into deposits so far vs interest
  const bars = useMemo(() => {
    const out: { label: string; int: number; dep: number }[] = [];
    let cum = 0;
    for (const o of rows) {
      cum += o.yd;
      const h = mat ? (o.bal / mat) * 100 : 0;
      const dh = o.bal ? (Math.min(cum, o.bal) / o.bal) * 100 : 0;
      out.push({ label: o.label, int: (h * (100 - dh)) / 100, dep: (h * dh) / 100 });
    }
    return out;
  }, [rows, mat]);

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <h1>PPF calculator</h1>
          <p>See what your Public Provident Fund grows to. Interest is worked out monthly on the balance and credited once a year, the way the scheme actually does it.</p>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <span className={styles.lab}>How often you deposit</span>
            <div className={styles.seg} role="group" aria-label="Deposit frequency">
              <button type="button" aria-pressed={s.mode === "y"} onClick={() => switchMode("y")}>Once a year</button>
              <button type="button" aria-pressed={s.mode === "m"} onClick={() => switchMode("m")}>Every month</button>
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="amt">
              {s.mode === "y" ? "Yearly deposit" : "Monthly deposit"}{" "}
              <span className={styles.hint}>{s.mode === "y" ? "₹500 to ₹1,50,000" : "up to ₹12,500"}</span>
            </label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="amt" type="number" inputMode="numeric" min={0} step={500} value={s.amt}
                onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.chips}>
              {PRESETS[s.mode].map((v) => (
                <button key={v} type="button" onClick={() => set({ amt: v })}>{short(v)}{s.mode === "m" ? "/mo" : "/yr"}</button>
              ))}
            </div>
            <div className={styles.warn}>{view.warn}</div>
          </div>

          <div>
            <span className={styles.lab}>Extra deposits <span className={styles.hint}>one-time top-ups on top of the regular amount</span></span>
            {s.extras.map((e) => (
              <div key={e.id}>
                <div className={`${styles.ex} ${dated ? "" : styles.ym}`}>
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
                    <span>₹</span>
                    <input type="number" inputMode="numeric" min={0} step={500} aria-label="Extra amount" value={+e.amt || 0}
                      onChange={(ev) => setExtra(e.id, { amt: +ev.target.value || 0 })} />
                  </div>
                  <button type="button" className={styles.del} aria-label="Remove"
                    onClick={() => set({ extras: s.extras.filter((x) => x.id !== e.id) })}>×</button>
                </div>
                <p className={`${styles.exh} ${view.exStatus[e.id]?.bad ? styles.bad : ""}`}>
                  {view.exStatus[e.id]?.t || (dated ? "" : `Year ${+e.y || 1}`)}
                </p>
              </div>
            ))}
            <button type="button" className={styles.add} onClick={addExtra}>+ Add extra deposit</button>
          </div>

          <div>
            <label className={styles.lab} htmlFor="rate">Interest rate <span className={styles.hint}>% a year</span></label>
            <div className={styles.inrow}>
              <input type="range" min={5} max={10} step={0.05} aria-label="Interest rate slider" value={s.rate}
                onChange={(e) => setRate(+e.target.value)} />
              <input id="rate" className={styles.narrow} type="number" inputMode="decimal" step={0.05} min={1} max={15} value={s.rate}
                onChange={(e) => setRate(+e.target.value)} />
            </div>
          </div>

          <div>
            <label className={styles.lab} htmlFor="od">Opening date <span className={styles.hint}>optional</span></label>
            <div className={styles.inrow}>
              <input id="od" type="date" value={s.open} onChange={(e) => setOpen(e.target.value)} />
              <button type="button" className={styles.clr} aria-label="Clear opening date" onClick={() => setOpen("")}>Clear</button>
            </div>
          </div>

          <div>
            <span className={styles.lab}>Maturity date</span>
            <div className={styles.seg} role="group" aria-label="How maturity is set">
              <button type="button" aria-pressed={s.matMode === "tenure"} onClick={() => setMatMode("tenure")}>From tenure</button>
              <button type="button" aria-pressed={s.matMode === "manual"} onClick={() => setMatMode("manual")}>Enter date</button>
            </div>
          </div>

          {s.matMode === "tenure" && (
            <div>
              <label className={styles.lab} htmlFor="yrs">Tenure <span className={styles.hint}>15 years, then extend in 5-year blocks</span></label>
              <div className={styles.inrow}>
                <input type="range" min={15} max={50} step={5} aria-label="Tenure slider" value={s.yrs}
                  onChange={(e) => setYrs(+e.target.value)} />
                <input id="yrs" className={styles.narrow} type="number" inputMode="numeric" min={15} max={50} step={5} value={s.yrs}
                  onChange={(e) => setYrs(+e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label className={styles.lab} htmlFor="md">Maturity date</label>
            <input id="md" type="date" readOnly={s.matMode === "tenure"}
              value={s.matMode === "tenure" ? (view.md ? iso(view.md) : "") : s.mat}
              onChange={(e) => { if (s.matMode === "manual") set({ mat: e.target.value }); }} />
            <div className={`${styles.hint} ${view.bad ? styles.bad : ""}`} style={{ marginTop: 6 }}>{view.hint}</div>
            <label className={styles.chk} style={{ opacity: view.extOn ? 1 : 0.5 }}>
              <input type="checkbox" checked={s.ext} disabled={!view.extOn} onChange={(e) => set({ ext: e.target.checked })} />
              Keep depositing during extensions
            </label>
          </div>

          <p className={styles.note}>Deposits are assumed to be made by the 5th, so they earn interest for that month.</p>
        </form>

        <section className={styles.res} aria-live="polite">
          <p className={styles.k}>{view.head}</p>
          <div className={styles.big}>{inr(mat)}</div>
          <div className={styles.trio}>
            <div><span className={styles.k}>You invest</span><b>{short(inv)}</b></div>
            <div><span className={styles.k}>Interest earned</span><b>{short(mat - inv)}</b></div>
            <div><span className={styles.k}>Money multiplied</span><b>{inv ? (mat / inv).toFixed(2) + "×" : "–"}</b></div>
          </div>
          <div className={styles.split}><i style={{ width: (mat ? (inv / mat) * 100 : 0) + "%" }} /></div>
          <div className={styles.key}>
            <span style={{ ["--c" as string]: "var(--teal)" }}>Your deposits</span>
            <span style={{ ["--c" as string]: "var(--int)" }}>Interest (tax-free)</span>
          </div>
          <div className={styles.chart}>
            <div className={styles.bars} role="img" aria-label="Balance at the end of each year">
              {bars.map((b, i) => (
                <div key={b.label} onClick={() => setPicked(i)}>
                  <s style={{ height: b.int + "%" }} />
                  <u style={{ height: b.dep + "%" }} />
                </div>
              ))}
            </div>
            <div className={styles.axis}><span>{rows[0]?.label}</span><span>{rows[rows.length - 1]?.label}</span></div>
            <div className={styles.tip}>
              {pickedRow ? `${pickedRow.label}: balance ${inr(pickedRow.bal)}, interest that year ${inr(pickedRow.interest)}` : "Tap a bar to see that year."}
            </div>
          </div>
        </section>
      </div>

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Year by year</h2>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Opening</th><th>Deposited</th><th>Interest</th><th>Closing</th></tr></thead>
            <tbody>
              {rows.map((o, i) => (
                <tr key={o.label} className={`${o.ext ? styles.extRow : ""} ${picked === i ? styles.on : ""}`}>
                  <td>{o.label}</td><td>{inr(o.open)}</td><td>{inr(o.yd)}</td><td>{inr(o.interest)}</td><td>{inr(o.bal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Current rate is 7.1%</b> for October–December 2026. It has stayed at 7.1% since April 2020. The rate for January–March 2027 is due around 31 December.</li>
          <li><b>Limits:</b> at least ₹500 and at most ₹1,50,000 in a financial year, in up to 12 deposits.</li>
          <li><b>Deposit by the 5th.</b> Interest for a month is paid on the lowest balance between the 5th and the month&apos;s end, so a lump sum by 5 April earns the most.</li>
          <li><b>Tax:</b> deposits qualify for Section 80C under the old regime, and interest and maturity amount are tax-free (EEE).</li>
          <li><b>Extensions:</b> after 15 years you can extend in 5-year blocks, with or without fresh deposits.</li>
        </ul>
        <small>This is an estimate. The government reviews the rate every quarter, so the real maturity amount can differ. Without an opening date it counts one deposit a year for each year of tenure. With an opening date it works month by month: the account matures on 1 April after 15 full financial years following the year you open it, a deposit made after the 5th earns nothing for that month, and interest is credited every 31 March and on the maturity date.</small>
      </section>
    </div>
  );
}
