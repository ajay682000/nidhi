// Indian income tax for FY 2026-27 (tax year 2026-27), resident individuals.
// Slabs, rebate and standard deduction are unchanged from FY 2025-26.
// Covers income taxed at normal slab rates (salary, interest, rent, etc.),
// not capital gains or other special-rate income.

export type Age = "lt60" | "60to80" | "80plus";
export type Regime = "new" | "old";

export type TaxInputs = {
  salary: number; // gross salary / pension for the year
  other: number; // other income at slab rates: interest, rent (after 30%), etc.
  age: Age;
  // old-regime deductions and exemptions
  hra: number; // exempt HRA
  c80: number; // 80C: PF, PPF, ELSS, life insurance, principal, fees
  d80: number; // 80D: health insurance
  nps1b: number; // 80CCD(1B): own NPS
  homeInt: number; // 24(b): home loan interest, self-occupied
  otherDed: number; // 80E, 80G, 80TTA, professional tax, etc.
  // allowed in both regimes
  empNps: number; // 80CCD(2): employer's NPS contribution
};

export type SlabLine = { from: number; to: number | null; rate: number; amount: number; tax: number };

export type RegimeResult = {
  regime: Regime;
  gross: number;
  deductions: { label: string; amount: number }[];
  totalDed: number;
  taxable: number;
  slabs: SlabLine[];
  slabTax: number;
  rebate: number;
  surcharge: number;
  cess: number;
  total: number;
  effRate: number;
};

export const TAX_DEFAULTS: TaxInputs = {
  salary: 1500000,
  other: 0,
  age: "lt60",
  hra: 0,
  c80: 150000,
  d80: 25000,
  nps1b: 0,
  homeInt: 0,
  otherDed: 0,
  empNps: 0,
};

export const LIMITS = { c80: 150000, nps1b: 50000, homeInt: 200000, d80: 100000 };
export const STD_DED = { new: 75000, old: 50000 };
export const REBATE = { new: { upto: 1200000, max: 60000 }, old: { upto: 500000, max: 12500 } };

const NEW_SLABS: [number, number][] = [
  [400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30],
];
const oldSlabs = (age: Age): [number, number][] => {
  const nil = age === "80plus" ? 500000 : age === "60to80" ? 300000 : 250000;
  return ([[nil, 0], [500000, 5], [1000000, 20], [Infinity, 30]] as [number, number][]).filter(([to], i, a) => i === 0 || to > a[0][0]);
};

function slabTax(income: number, slabs: [number, number][]) {
  const lines: SlabLine[] = [];
  let prev = 0, tax = 0;
  for (const [to, rate] of slabs) {
    const amount = Math.max(0, Math.min(income, to) - prev);
    const t = (amount * rate) / 100;
    lines.push({ from: prev, to: to === Infinity ? null : to, rate, amount, tax: t });
    tax += t;
    prev = to;
  }
  return { lines, tax };
}

const SURCHARGE: Record<Regime, [number, number][]> = {
  new: [[5e6, 10], [1e7, 15], [2e7, 25]],
  old: [[5e6, 10], [1e7, 15], [2e7, 25], [5e7, 37]],
};

/** Surcharge with marginal relief: the extra tax past a threshold can't exceed the extra income. */
function surchargeFor(taxable: number, tax: number, regime: Regime, slabs: [number, number][]) {
  const tiers = SURCHARGE[regime];
  let idx = -1;
  for (let i = 0; i < tiers.length; i++) if (taxable > tiers[i][0]) idx = i;
  if (idx < 0) return 0;
  const [threshold, rate] = tiers[idx];
  const sur = (tax * rate) / 100;
  const prevRate = idx > 0 ? tiers[idx - 1][1] : 0;
  const atThreshold = slabTax(threshold, slabs).tax * (1 + prevRate / 100);
  const cap = atThreshold + (taxable - threshold) - tax;
  return Math.max(0, Math.min(sur, cap));
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(v || 0, max));

export function calcTax(s: TaxInputs, regime: Regime): RegimeResult {
  const salary = Math.max(0, s.salary), other = Math.max(0, s.other);
  const gross = salary + other;
  const deductions: { label: string; amount: number }[] = [];
  const add = (label: string, amount: number) => { if (amount > 0) deductions.push({ label, amount }); };

  add("Standard deduction", Math.min(salary, STD_DED[regime]));
  add("Employer's NPS, 80CCD(2)", Math.max(0, s.empNps));
  if (regime === "old") {
    add("HRA exemption", Math.max(0, s.hra));
    add("80C", clamp(s.c80, LIMITS.c80));
    add("80D health insurance", clamp(s.d80, LIMITS.d80));
    add("80CCD(1B) NPS", clamp(s.nps1b, LIMITS.nps1b));
    add("Home loan interest, 24(b)", clamp(s.homeInt, LIMITS.homeInt));
    add("Other deductions", Math.max(0, s.otherDed));
  }
  const totalDed = Math.min(gross, deductions.reduce((a, d) => a + d.amount, 0));
  const taxable = Math.max(0, gross - totalDed);

  const slabsDef = regime === "new" ? NEW_SLABS : oldSlabs(s.age);
  const { lines, tax } = slabTax(taxable, slabsDef);

  // rebate (87A, now section 157), with marginal relief just above the limit in the new regime
  const rb = REBATE[regime];
  let rebate = 0;
  if (taxable <= rb.upto) rebate = Math.min(tax, rb.max);
  else if (regime === "new") rebate = Math.max(0, tax - (taxable - rb.upto));
  const afterRebate = tax - rebate;

  const surcharge = surchargeFor(taxable, afterRebate, regime, slabsDef);
  const cess = ((afterRebate + surcharge) * 4) / 100;
  const total = afterRebate + surcharge + cess;
  return {
    regime, gross, deductions, totalDed, taxable, slabs: lines, slabTax: tax, rebate, surcharge, cess, total,
    effRate: gross ? (total / gross) * 100 : 0,
  };
}

/** Old-regime deductions (on top of standard deduction) at which the old regime matches the new one. */
export function breakEvenDeductions(s: TaxInputs): number | null {
  const target = calcTax(s, "new").total;
  const base: TaxInputs = { ...s, hra: 0, c80: 0, d80: 0, nps1b: 0, homeInt: 0, otherDed: 0 };
  const oldWith = (d: number) => calcTax({ ...base, otherDed: d }, "old").total;
  if (oldWith(0) <= target) return 0;
  const hi = s.salary + s.other;
  if (oldWith(hi) > target) return null;
  let lo = 0, up = hi;
  for (let k = 0; k < 60; k++) { const mid = (lo + up) / 2; if (oldWith(mid) <= target) up = mid; else lo = mid; }
  return Math.ceil(up / 100) * 100;
}
