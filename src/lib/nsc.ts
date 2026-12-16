// National Savings Certificate (VIII issue).
// - 5-year term. Interest compounds yearly and is paid with the principal at maturity.
// - ₹1,000 minimum, in multiples of ₹100, no upper limit.
// - Old tax regime: the deposit qualifies for 80C. Interest is taxable every year, but interest for
//   years 1–4 counts as reinvested, so it can also be claimed under 80C. Year 5 interest is just taxed.
// - New regime: no 80C, and all the interest is taxed at your slab.

export type NscInputs = {
  amount: number;
  rate: number; // % a year
  purchase: string; // ISO date, or "" for today
  slab: number; // %
  room80c: number; // 80C room left this year, for the deposit itself
};

export type NscYear = { year: number; opening: number; interest: number; closing: number; claim80c: boolean };

export type NscResult = {
  rows: NscYear[];
  maturity: number;
  interest: number;
  multiple: number;
  depositDeduction: number;
  newRegime: { tax: number; net: number; yieldPct: number };
  oldRegime: { saving: number; tax: number; net: number; yieldPct: number };
};

export const NSC_TERM = 5;
export const NSC_MIN = 1000;
export const NSC_RATE = 7.7;
export const LIMIT_80C = 150000;

export const NSC_DEFAULTS: NscInputs = { amount: 100000, rate: NSC_RATE, purchase: "", slab: 20, room80c: LIMIT_80C };

/** Effective yearly yield that turns `start` into `end` over the term. */
const yieldOf = (start: number, end: number) => (start > 0 && end > 0 ? (Math.pow(end / start, 1 / NSC_TERM) - 1) * 100 : 0);

export function calcNsc(s: NscInputs): NscResult {
  const P = Math.max(0, s.amount);
  const r = s.rate / 100;
  const rows: NscYear[] = [];
  let bal = P;
  for (let y = 1; y <= NSC_TERM; y++) {
    const interest = bal * r;
    rows.push({ year: y, opening: bal, interest, closing: bal + interest, claim80c: y < NSC_TERM });
    bal += interest;
  }
  const maturity = bal;
  const interest = maturity - P;
  const t = (s.slab / 100) * 1.04; // with 4% cess

  // new regime: every year's interest is taxed, no deduction
  const newTax = interest * t;
  // old regime, best case: deposit and years 1–4 interest claimed under 80C (if you have room),
  // so only year 5 interest is taxed in effect; the deposit itself saves tax up to the room left.
  const depositDeduction = Math.min(P, Math.max(0, s.room80c));
  const saving = depositDeduction * t;
  const oldTax = rows[NSC_TERM - 1].interest * t;

  return {
    rows, maturity, interest, multiple: P ? maturity / P : 0, depositDeduction,
    newRegime: { tax: newTax, net: maturity - newTax, yieldPct: yieldOf(P, maturity - newTax) },
    oldRegime: { saving, tax: oldTax, net: maturity - oldTax + saving, yieldPct: yieldOf(P, maturity - oldTax + saving) },
  };
}
