"use client";

import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import { useEffect, useMemo, useState } from "react";
import styles from "./rd.module.css";
import { fmtDate, inr, iso, parseDate, short } from "@/lib/ppf";
import { TDS_LIMIT } from "@/lib/fd";
import { RD_DEFAULTS, RD_SENIOR_EXTRA, calcRd, type RdInputs } from "@/lib/rd";

const KEY = "rd-calc-v1";
const FALLBACK_TODAY = new Date(2026, 0, 1); // replaced by the real date after hydration
const AMOUNTS = [1000, 2000, 5000, 10000, 25000];
const TENURES = [12, 24, 36, 60, 120];
const SLABS = [0, 5, 10, 15, 20, 30];

const tenureText = (n: number) => {
  const y = Math.floor(n / 12), m = n % 12;
  return [y ? y + (y === 1 ? " year" : " years") : "", m ? m + (m === 1 ? " month" : " months") : ""].filter(Boolean).join(" ") || "0 months";
};

export default function RdCalculator() {
  const [s, setS] = useState<RdInputs>(RD_DEFAULTS);
  const [today, setToday] = useState<Date>(FALLBACK_TODAY);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const t = new Date();
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore after hydration
      if (v) setS({ ...RD_DEFAULTS, ...v });
    } catch {}
    setToday(new Date(t.getFullYear(), t.getMonth(), t.getDate()));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const set = (patch: Partial<RdInputs>) => { setS((p) => ({ ...p, ...patch })); setPicked(null); };
  const setMonths = (v: number) => { const n = Math.round(v); if (n >= 6 && n <= 120) set({ months: n }); };
  const start = parseDate(s.start) || today;

  const view = useMemo(() => {
    const res = calcRd(s, start);
    const interest = res.mat - res.inv;
    const limit = s.senior ? TDS_LIMIT.senior : TDS_LIMIT.normal;
    const tdsRows = res.rows.filter((o) => o.interest > limit).map((o) => o.label);
    let warn = "";
    if (s.amt < 100) warn = "Most banks need at least ₹100 a month.";
    else if (s.months % 3) warn = "Many banks only allow RD tenures in multiples of 3 months.";
    return { res, interest, afterTax: interest * (1 - s.tax / 100), tdsRows, limit, warn };
  }, [s, start]);

  const { res, interest } = view;
  const bars = useMemo(() => {
    const top = res.mat || 1;
    const out: { label: string; dep: number; int: number }[] = [];
    let cum = 0;
    for (const o of res.rows) {
      cum += o.deposited;
      out.push({ label: o.label, dep: (cum / top) * 100, int: ((o.close - cum) / top) * 100 });
    }
    return out;
  }, [res]);
  const pickedRow = picked != null ? res.rows[picked] : null;
  const depPct = res.mat ? (res.inv / res.mat) * 100 : 100;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.back}><BackBrand /></Link>
          <div className={styles.headRow}>
            <div>
              <h1>RD calculator</h1>
              <p>Put away a fixed amount every month and see what it adds up to. Interest is compounded every quarter on each instalment, the way banks and the post office do it.</p>
            </div>
            <span className={styles.badge} aria-hidden="true">RD</span>
          </div>
        </div>
      </header>

      <div className={`${styles.wrap} ${styles.main}`}>
        <form className={styles.card} onSubmit={(e) => e.preventDefault()} noValidate>
          <div className={styles.field}>
            <label className={styles.lab} htmlFor="rd-amt">Monthly instalment</label>
            <div className={styles.money}>
              <span>₹</span>
              <input id="rd-amt" type="number" inputMode="numeric" min={0} step={500} value={s.amt}
                onChange={(e) => set({ amt: Math.max(0, +e.target.value || 0) })} />
            </div>
            <div className={styles.pills}>
              {AMOUNTS.map((v) => (
                <button key={v} type="button" aria-pressed={s.amt === v} onClick={() => set({ amt: v })}>{short(v)}</button>
              ))}
            </div>
            {view.warn && <p className={styles.warn}>{view.warn}</p>}
          </div>

          <div className={styles.field}>
            <label className={styles.lab} htmlFor="rd-months">Tenure <span className={styles.hint}>{tenureText(s.months)}</span></label>
            <div className={styles.inrow}>
              <input type="range" min={6} max={120} step={3} aria-label="Tenure slider in months" value={s.months}
                onChange={(e) => setMonths(+e.target.value)} />
              <div className={styles.unit}>
                <input id="rd-months" type="number" inputMode="numeric" min={6} max={120} value={s.months}
                  onChange={(e) => setMonths(+e.target.value)} />
                <span>mo</span>
              </div>
            </div>
            <div className={styles.pills}>
              {TENURES.map((n) => (
                <button key={n} type="button" aria-pressed={s.months === n} onClick={() => set({ months: n })}>{n / 12} yr</button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.lab} htmlFor="rd-rate">Interest rate <span className={styles.hint}>% a year, from your bank</span></label>
            <div className={styles.inrow}>
              <input type="range" min={3} max={10} step={0.05} aria-label="Interest rate slider" value={s.rate}
                onChange={(e) => set({ rate: +e.target.value })} />
              <div className={styles.unit}>
                <input id="rd-rate" type="number" inputMode="decimal" min={0.1} max={15} step={0.05} value={s.rate}
                  onChange={(e) => { const v = +e.target.value; if (v > 0 && v <= 15) set({ rate: v }); }} />
                <span>%</span>
              </div>
            </div>
            <label className={styles.toggle}>
              <input type="checkbox" role="switch" checked={s.senior} onChange={(e) => set({ senior: e.target.checked })} />
              <i aria-hidden="true" />
              Senior citizen <span className={styles.hint}>+{RD_SENIOR_EXTRA}% at most banks</span>
            </label>
          </div>

          <div className={styles.two}>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="rd-start">First instalment</label>
              <input id="rd-start" type="date" value={s.start || (loaded ? iso(today) : "")} onChange={(e) => set({ start: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.lab} htmlFor="rd-tax">Tax slab</label>
              <select id="rd-tax" value={s.tax} onChange={(e) => set({ tax: +e.target.value })}>
                {SLABS.map((t) => <option key={t} value={t}>{t === 0 ? "Ignore tax" : t + "%"}</option>)}
              </select>
            </div>
          </div>
        </form>

        <section className={styles.results} aria-live="polite">
          <div className={styles.hero}>
            <p className={styles.k}>Maturity value</p>
            <div className={styles.big}>{inr(res.mat)}</div>
            <p className={styles.sub}>
              {loaded ? <>Matures on <b>{fmtDate(res.end)}</b> after {s.months} instalments</> : " "}
            </p>
            <div className={styles.bar}><i style={{ width: depPct + "%" }} /></div>
          </div>

          <div className={styles.tiles}>
            <div><span className={styles.k}>You deposit</span><b>{short(res.inv)}</b></div>
            <div className={styles.accent}><span className={styles.k}>Interest earned</span><b>{short(interest)}</b></div>
            <div><span className={styles.k}>Rate applied</span><b>{res.rate.toFixed(2)}%</b></div>
            <div><span className={styles.k}>{s.tax ? "Interest after tax" : "Growth"}</span><b>{s.tax ? short(view.afterTax) : res.inv ? "+" + ((interest / res.inv) * 100).toFixed(1) + "%" : "–"}</b></div>
          </div>

          <div className={styles.chartCard}>
            <div className={styles.chartHead}>
              <h2>Growth by year</h2>
              <div className={styles.key}>
                <span style={{ ["--c" as string]: "var(--indigo)" }}>Deposits</span>
                <span style={{ ["--c" as string]: "var(--int)" }}>Interest</span>
              </div>
            </div>
            <div className={styles.bars} role="img" aria-label="Balance at the end of each year">
              {bars.map((b, i) => (
                <button key={b.label} type="button" aria-label={`${b.label}`} className={picked === i ? styles.on : ""} onClick={() => setPicked(i)}>
                  <s style={{ height: b.int + "%" }} />
                  <u style={{ height: b.dep + "%" }} />
                  <em>{i + 1}</em>
                </button>
              ))}
            </div>
            <p className={styles.tip}>
              {pickedRow ? `${pickedRow.label}: balance ${inr(pickedRow.close)}, interest that year ${inr(pickedRow.interest)}` : "Tap a bar to see that year."}
            </p>
          </div>
        </section>
      </div>

      {view.tdsRows.length > 0 && (
        <div className={styles.wrap}>
          <p className={styles.notice}>
            Interest in {view.tdsRows.join(", ")} is over {inr(view.limit)}, so the bank will likely deduct 10% TDS.
            Submit Form {s.senior ? "15H" : "15G"} if your total income is under the taxable limit.
          </p>
        </div>
      )}

      <section className={`${styles.wrap} ${styles.tbl}`}>
        <h2>Year by year</h2>
        <div className={styles.scroll}>
          <table>
            <thead><tr><th>Year</th><th>Until</th><th>Deposited</th><th>Interest</th><th>Balance</th></tr></thead>
            <tbody>
              {res.rows.map((o, i) => (
                <tr key={o.label} className={picked === i ? styles.on : ""} onClick={() => setPicked(i)}>
                  <td>{o.label}</td><td>{loaded ? fmtDate(o.to) : ""}</td><td>{inr(o.deposited)}</td><td>{inr(o.interest)}</td><td>{inr(o.close)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.notes}`}>
        <h2>Good to know</h2>
        <ul>
          <li><b>Same date every month.</b> Instalments are due on the same date as your first one. Late instalments usually attract a small penalty.</li>
          <li><b>Tenure:</b> banks offer 6 months to 10 years, usually in multiples of 3 months. A post office RD runs for 5 years.</li>
          <li><b>Rate is locked</b> when you open the RD and stays the same for the whole tenure, even if rates change later.</li>
          <li><b>Tax:</b> interest is taxed at your slab every year it accrues, not just at maturity. Banks deduct 10% TDS above ₹50,000 of interest a year (₹1,00,000 for senior citizens).</li>
          <li><b>Safety:</b> bank RDs are covered by DICGC insurance up to ₹5 lakh per depositor per bank. Post office RDs are backed by the government.</li>
        </ul>
        <small>This is an estimate using the standard quarterly-compounding formula. Your bank may round each quarter&apos;s interest, so its figure can be off by a few rupees.</small>
      </section>
    </div>
  );
}
