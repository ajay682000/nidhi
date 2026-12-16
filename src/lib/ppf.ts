// PPF (Public Provident Fund) calculation helpers.
// Interest is worked out monthly on the balance and credited once a year (31 March),
// as the scheme does. Deposits made by the 5th earn interest for that month.

export type Mode = "y" | "m"; // yearly or monthly deposits
export type MatMode = "tenure" | "manual";

export type Extra = {
  id: string;
  y: number; // year number (used when there is no opening date)
  m: number; // month within the financial year, 0 = April ... 11 = March
  d: string; // ISO date (used when there is an opening date)
  amt: number;
};

export type Inputs = {
  mode: Mode;
  amt: number;
  rate: number;
  yrs: number;
  ext: boolean;
  open: string;
  matMode: MatMode;
  mat: string;
  extras: Extra[];
};

export type Row = {
  label: string;
  open: number;
  yd: number;
  interest: number;
  bal: number;
  ext: boolean;
};

export type Result = { rows: Row[]; inv: number; mat: number };

export const YEARLY_LIMIT = 150000;
export const MONTHS = [
  "April", "May", "June", "July", "August", "September",
  "October", "November", "December", "January", "February", "March",
];

export const DEFAULTS: Inputs = {
  mode: "y",
  amt: 150000,
  rate: 7.1,
  yrs: 15,
  ext: true,
  open: "",
  matMode: "tenure",
  mat: "",
  extras: [],
};

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const short = (n: number) =>
  n >= 1e7 ? "₹" + (n / 1e7).toFixed(2) + " Cr" : n >= 1e5 ? "₹" + (n / 1e5).toFixed(2) + " L" : inr(n);

export function parseDate(v: string): Date | null {
  if (!v) return null;
  const [y, m, d] = v.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}
export const iso = (d: Date) =>
  d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export const fmtDate = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const fyLabel = (y: number) => "FY " + y + "-" + String((y + 1) % 100).padStart(2, "0");

export const fyStartOf = (d: Date) => (d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1);
/** Maturity is 1 April after `yrs` full financial years following the year of opening. */
export const stdMaturity = (od: Date, yrs: number) => new Date(fyStartOf(od) + 1 + yrs, 3, 1);

export function span(a: Date, b: Date) {
  let mo = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) mo--;
  const y = Math.floor(mo / 12), m = mo % 12;
  return y + (y === 1 ? " year" : " years") + (m ? " " + m + (m === 1 ? " month" : " months") : "");
}

/** Without dates: one row per year of tenure, deposits at the start of each month/year. */
export function calcSimple(s: Inputs): Result {
  const r = s.rate / 100, rows: Row[] = [];
  let bal = 0, inv = 0;
  for (let y = 1; y <= s.yrs; y++) {
    const dep = y <= 15 || s.ext, open = bal;
    let interest = 0, yd = 0;
    for (let m = 1; m <= 12; m++) {
      let d = 0;
      if (dep) {
        if (s.mode === "y" && m === 1) d = s.amt;
        if (s.mode === "m") d = s.amt;
        for (const e of s.extras) if (+e.y === y && +e.m === m - 1) d += +e.amt || 0;
      }
      bal += d; yd += d;
      interest += (bal * r) / 12;
    }
    interest = Math.round(interest);
    bal += interest; inv += yd;
    rows.push({ label: "Year " + y, open, yd, interest, bal, ext: y > 15 });
  }
  return { rows, inv, mat: bal };
}

/** With dates: month by month from opening to maturity, interest credited each 31 March and at maturity. */
export function calcDates(s: Inputs, od: Date, md: Date): Result {
  const r = s.rate / 100, rows: (Row & { fy: number })[] = [];
  const fy0 = fyStartOf(od), extFrom = fy0 + 16;
  const extras = s.extras.map((e) => ({ d: parseDate(e.d), amt: +e.amt || 0 }));
  let bal = 0, inv = 0, acc = 0;
  let row: (Row & { fy: number }) | null = null;
  let y = od.getFullYear(), m = od.getMonth();
  const endY = md.getFullYear(), endM = md.getMonth();
  while (y < endY || (y === endY && m < endM)) {
    const fy = m >= 3 ? y : y - 1;
    if (!row || row.fy !== fy) {
      row = { fy, label: fyLabel(fy), open: bal, yd: 0, interest: 0, bal: 0, ext: fy >= extFrom };
      rows.push(row);
    }
    const first = y === od.getFullYear() && m === od.getMonth();
    const canDep = fy < extFrom || s.ext;
    let d = 0, xOn = 0, xLate = 0;
    if (canDep) {
      if (s.mode === "m") d = s.amt;
      else if (first || m === 3) d = s.amt;
      for (const e of extras) {
        if (e.d && e.d >= od && e.d.getFullYear() === y && e.d.getMonth() === m) {
          if (e.d.getDate() > 5) xLate += e.amt; else xOn += e.amt;
        }
      }
    }
    // a deposit made after the 5th earns nothing for that month
    const late = first && od.getDate() > 5;
    acc += (((late ? bal : bal + d) + xOn) * r) / 12;
    d += xOn + xLate;
    bal += d; row.yd += d; inv += d;
    if (m === 2) { const i = Math.round(acc); bal += i; row.interest += i; acc = 0; }
    row.bal = bal;
    m++; if (m > 11) { m = 0; y++; }
  }
  if (acc > 0 && row) { const i = Math.round(acc); bal += i; row.interest += i; row.bal = bal; }
  return { rows, inv, mat: bal };
}
