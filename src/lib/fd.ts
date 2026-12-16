// Fixed deposit helpers, following how Indian banks usually work it out:
// - tenure under 6 months (181 days): simple interest
// - otherwise interest is compounded every quarter (or the chosen frequency),
//   and the days left after the last full period earn simple interest
// - payout FDs pay interest out instead; monthly payout is the quarterly rate
//   discounted to a monthly figure, as banks do

export type Payout = "cum" | "m" | "q" | "h" | "y";
export type Comp = 12 | 4 | 2 | 1;

export type FdInputs = {
  amt: number;
  rate: number;
  y: number;
  m: number;
  d: number;
  start: string;
  senior: boolean;
  payout: Payout;
  comp: Comp;
  tax: number;
};

export type FdRow = { label: string; to: Date; open: number; interest: number; close: number };

export type FdResult = {
  start: Date;
  end: Date;
  days: number;
  rate: number;
  rows: FdRow[];
  interest: number;
  mat: number;
  perPayout: number;
  simple: boolean;
  yieldPa: number;
};

export const FD_DEFAULTS: FdInputs = {
  amt: 100000,
  rate: 7,
  y: 5,
  m: 0,
  d: 0,
  start: "",
  senior: false,
  payout: "cum",
  comp: 4,
  tax: 0,
};

export const PAYOUT_FREQ: Record<Exclude<Payout, "cum">, number> = { m: 12, q: 4, h: 2, y: 1 };
export const SENIOR_EXTRA = 0.5;
export const TDS_LIMIT = { normal: 50000, senior: 100000 };

const DAY = 864e5;
export const addMonths = (d: Date, n: number) => {
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(d.getDate(), last));
  return t;
};
export const daysBetween = (a: Date, b: Date) => Math.round((+b - +a) / DAY);

export function fdEnd(start: Date, s: Pick<FdInputs, "y" | "m" | "d">) {
  const e = addMonths(start, (+s.y || 0) * 12 + (+s.m || 0));
  return new Date(e.getFullYear(), e.getMonth(), e.getDate() + (+s.d || 0));
}

export function calcFd(s: FdInputs, start: Date): FdResult {
  const end = fdEnd(start, s);
  const days = daysBetween(start, end);
  const rate = s.rate + (s.senior ? SENIOR_EXTRA : 0);
  const r = rate / 100;
  const P = s.amt;
  const simple = days < 181;

  // tenure-year buckets
  const rows: FdRow[] = [];
  for (let i = 1; ; i++) {
    const to = addMonths(start, 12 * i);
    rows.push({ label: "Year " + i, to: to < end ? to : end, open: 0, interest: 0, close: 0 });
    if (to >= end) break;
  }
  const rowFor = (d: Date) => rows.find((o) => d <= o.to) || rows[rows.length - 1];

  let interest = 0, perPayout = 0;
  const cum = s.payout === "cum";

  if (simple) {
    interest = (P * r * days) / 365;
    rows[0].interest = interest;
  } else if (cum) {
    const step = 12 / s.comp;
    let bal = P, last = start;
    for (let k = 1; ; k++) {
      const next = addMonths(start, k * step);
      if (next > end) break;
      const i = bal * (r / s.comp);
      bal += i; rowFor(next).interest += i; last = next;
    }
    const left = daysBetween(last, end);
    if (left > 0) { const i = (bal * r * left) / 365; bal += i; rows[rows.length - 1].interest += i; }
    interest = bal - P;
  } else {
    const f = PAYOUT_FREQ[s.payout as Exclude<Payout, "cum">];
    perPayout = f === 12 ? P * (Math.pow(1 + r / 4, 1 / 3) - 1) : (P * r) / f;
    let last = start;
    for (let k = 1; ; k++) {
      const next = addMonths(start, (k * 12) / f);
      if (next > end) break;
      interest += perPayout; rowFor(next).interest += perPayout; last = next;
    }
    const left = daysBetween(last, end);
    if (left > 0) { const i = (P * r * left) / 365; interest += i; rows[rows.length - 1].interest += i; }
  }

  // opening / closing balances (payout FDs stay at the principal)
  let bal = P;
  for (const o of rows) {
    o.open = bal;
    o.close = cum ? bal + o.interest : P;
    bal = o.close;
  }

  const mat = P + (cum ? interest : 0);
  const yieldPa = cum && days > 0 && P > 0 ? Math.pow((P + interest) / P, 365 / days) - 1 : r;
  return { start, end, days, rate, rows, interest, mat, perPayout, simple, yieldPa };
}
