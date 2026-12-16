// Loan EMI helpers (reducing balance, monthly rest, as Indian lenders use).
//   EMI = P × r × (1 + r)^n / ((1 + r)^n − 1),  r = yearly rate / 12
// An optional extra payment each month goes straight to the principal.

export type TenureUnit = "y" | "m";

export type EmiInputs = {
  amt: number;
  rate: number;
  tenure: number;
  unit: TenureUnit;
  start: string; // "YYYY-MM", empty = this month
  extra: number;
};

export type EmiMonth = { date: Date; emi: number; interest: number; principal: number; bal: number };
export type EmiYear = { year: number; principal: number; interest: number; paid: number; bal: number; paidPct: number };

export type EmiResult = {
  n: number;
  emi: number;
  months: EmiMonth[];
  years: EmiYear[];
  interest: number;
  total: number;
  end: Date;
};

export const EMI_DEFAULTS: EmiInputs = {
  amt: 5000000,
  rate: 8.5,
  tenure: 20,
  unit: "y",
  start: "",
  extra: 0,
};

export const LOAN_PRESETS = [
  { label: "Home", amt: 5000000, rate: 8.5, tenure: 20 },
  { label: "Car", amt: 800000, rate: 9.5, tenure: 5 },
  { label: "Personal", amt: 300000, rate: 12, tenure: 3 },
  { label: "Education", amt: 1000000, rate: 10, tenure: 7 },
];

export const parseMonth = (v: string): Date | null => {
  const [y, m] = (v || "").split("-").map(Number);
  return y && m ? new Date(y, m - 1, 1) : null;
};
export const monthIso = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
export const fmtMonth = (d: Date) => d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });

export function emiFor(P: number, yearlyRate: number, n: number) {
  if (P <= 0 || n <= 0) return 0;
  const r = yearlyRate / 1200;
  if (r === 0) return P / n;
  const f = Math.pow(1 + r, n);
  return (P * r * f) / (f - 1);
}

export function calcEmi(s: EmiInputs, start: Date, extra = s.extra): EmiResult {
  const n = Math.max(1, Math.round(s.unit === "y" ? s.tenure * 12 : s.tenure));
  const P = Math.max(0, s.amt);
  const r = s.rate / 1200;
  const emi = emiFor(P, s.rate, n);
  const months: EmiMonth[] = [];
  let bal = P;
  for (let i = 0; bal > 0.005 && i < n; i++) {
    const interest = bal * r;
    const principal = Math.min(bal, emi - interest + Math.max(0, extra));
    bal -= principal;
    months.push({ date: new Date(start.getFullYear(), start.getMonth() + i, 1), emi: interest + principal, interest, principal, bal: Math.max(0, bal) });
  }

  // calendar-year totals
  const years: EmiYear[] = [];
  let paidSoFar = 0;
  for (const m of months) {
    const y = m.date.getFullYear();
    let row = years[years.length - 1];
    if (!row || row.year !== y) { row = { year: y, principal: 0, interest: 0, paid: 0, bal: 0, paidPct: 0 }; years.push(row); }
    row.principal += m.principal; row.interest += m.interest; row.paid += m.emi; row.bal = m.bal;
    paidSoFar += m.principal;
    row.paidPct = P ? (paidSoFar / P) * 100 : 0;
  }

  const interest = months.reduce((a, m) => a + m.interest, 0);
  const end = months.length ? months[months.length - 1].date : start;
  return { n, emi, months, years, interest, total: P + interest, end };
}

// ---- No Cost EMI ----
// The seller gives an upfront discount equal to the bank's interest, so the bank
// lends only the discounted amount and your EMIs add up to the product price.
// What you still pay: 18% GST on each month's interest, the processing fee (+ GST),
// and any discount you'd have got for paying in full instead.

export type NoCostInputs = {
  price: number;
  months: number;
  rate: number; // bank's yearly interest rate
  fee: number; // processing fee before GST
  gst: number;
  cashDisc: number; // discount you'd get by paying in full instead
};

export type NoCostMonth = { n: number; emi: number; principal: number; interest: number; gst: number; out: number; bal: number };

export type NoCostResult = {
  emi: number;
  loan: number; // amount the bank actually lends
  discount: number; // upfront no-cost discount (= total interest)
  interest: number;
  gstTotal: number;
  feeTotal: number;
  extra: number; // what "no cost" really costs you over the price
  totalPaid: number;
  payInFull: number;
  vsFull: number; // extra over paying in full
  effRate: number; // effective yearly rate of the extra cost, %
  rows: NoCostMonth[];
};

export const NOCOST_DEFAULTS: NoCostInputs = { price: 60000, months: 6, rate: 16, fee: 199, gst: 18, cashDisc: 0 };
export const NOCOST_TENURES = [3, 6, 9, 12, 18, 24];

export function calcNoCost(s: NoCostInputs): NoCostResult {
  const n = Math.max(1, Math.round(s.months));
  const price = Math.max(0, s.price);
  const i = s.rate / 1200;
  const g = s.gst / 100;
  const emi = price / n;
  const loan = i > 0 ? (emi * (1 - Math.pow(1 + i, -n))) / i : price;
  const rows: NoCostMonth[] = [];
  let bal = loan, gstTotal = 0;
  for (let k = 1; k <= n; k++) {
    const interest = bal * i;
    const principal = emi - interest;
    const gst = interest * g;
    bal = Math.max(0, bal - principal);
    gstTotal += gst;
    rows.push({ n: k, emi, principal, interest, gst, out: emi + gst, bal });
  }
  const feeTotal = Math.max(0, s.fee) * (1 + g);
  const extra = gstTotal + feeTotal;
  const totalPaid = price + extra;
  const payInFull = Math.max(0, price - Math.max(0, s.cashDisc));
  const vsFull = totalPaid - payInFull;

  // effective rate: you get goods worth what paying in full would cost, pay the fee now,
  // then the monthly outflows. Solve the monthly rate x where both sides are equal.
  const npv = (x: number) => rows.reduce((a, r) => a + r.out / Math.pow(1 + x, r.n), 0) - (payInFull - feeTotal);
  let effRate = 0;
  if (payInFull - feeTotal > 0 && npv(0) > 0) {
    let lo = 0, hi = 1;
    for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2; if (npv(mid) > 0) lo = mid; else hi = mid; }
    effRate = lo * 1200;
  }
  return { emi, loan, discount: price - loan, interest: price - loan, gstTotal, feeTotal, extra, totalPaid, payInFull, vsFull, effRate, rows };
}
