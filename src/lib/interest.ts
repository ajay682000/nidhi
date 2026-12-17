// Simple and compound interest on a lump sum.
//   simple:   interest = P × r × t                     (interest only on the principal)
//   compound: amount   = P × (1 + r / f)^(f × t)       (interest on interest, f times a year)

export type InterestMode = "si" | "ci";
export type Freq = 1 | 2 | 4 | 12 | 365;

export type InterestInputs = {
  mode: InterestMode;
  principal: number;
  rate: number; // % a year
  years: number;
  months: number;
  freq: Freq; // compounding periods a year
};

export const INTEREST_DEFAULTS: InterestInputs = { mode: "ci", principal: 100000, rate: 8, years: 5, months: 0, freq: 4 };

export const FREQS: { f: Freq; label: string; short: string }[] = [
  { f: 1, label: "Yearly", short: "yearly" },
  { f: 2, label: "Half-yearly", short: "half-yearly" },
  { f: 4, label: "Quarterly", short: "quarterly" },
  { f: 12, label: "Monthly", short: "monthly" },
  { f: 365, label: "Daily", short: "daily" },
];

export type InterestRow = { year: number; t: number; si: number; ci: number }; // interest earned by the end of year t

export type InterestResult = {
  t: number; // years, with months as a fraction
  si: number; // simple interest
  ci: number; // compound interest
  siTotal: number;
  ciTotal: number;
  extra: number; // compound − simple
  eff: number; // effective yearly rate of the compound option, 0–1
  doubleSi: number | null; // years to double with simple interest
  doubleCi: number | null;
  rows: InterestRow[];
  valid: boolean;
};

export function calcInterest(s: InterestInputs): InterestResult {
  const p = Math.max(0, s.principal || 0);
  const r = Math.max(0, s.rate || 0) / 100;
  const t = Math.max(0, Math.min(50, Math.round(s.years || 0))) + Math.max(0, Math.min(11, Math.round(s.months || 0))) / 12;
  const f = s.freq || 1;
  const si = (at: number) => p * r * at;
  const ci = (at: number) => p * (Math.pow(1 + r / f, f * at) - 1);

  const rows: InterestRow[] = [];
  for (let y = 1; y < t + 1 - 1e-9; y++) {
    const at = Math.min(y, t);
    rows.push({ year: y, t: at, si: si(at), ci: ci(at) });
  }
  const SI = si(t), CI = ci(t);
  return {
    t, si: SI, ci: CI, siTotal: p + SI, ciTotal: p + CI, extra: CI - SI,
    eff: Math.pow(1 + r / f, f) - 1,
    doubleSi: r > 0 ? 1 / r : null,
    doubleCi: r > 0 ? Math.log(2) / (f * Math.log(1 + r / f)) : null,
    rows,
    valid: p > 0 && t > 0,
  };
}

/** "5 years 6 months", "8 months", "1 year" */
export function fmtSpan(t: number) {
  const total = Math.round(t * 12);
  const y = Math.floor(total / 12), m = total % 12;
  const part = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return [y ? part(y, "year") : "", m ? part(m, "month") : ""].filter(Boolean).join(" ") || "0 months";
}
