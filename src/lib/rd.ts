// Recurring deposit helpers. Indian banks compound RD interest every quarter,
// and each monthly instalment grows for the time it stays in the account:
//   value = Σ R × (1 + r/4)^(months left / 3)
// which is the formula bank and post office calculators use.

import { addMonths } from "./fd";

export type RdInputs = {
  amt: number;
  rate: number;
  months: number;
  start: string;
  senior: boolean;
  tax: number;
};

export type RdRow = { label: string; to: Date; deposited: number; interest: number; close: number };

export type RdResult = {
  start: Date;
  end: Date;
  rate: number;
  rows: RdRow[];
  inv: number;
  mat: number;
};

export const RD_DEFAULTS: RdInputs = {
  amt: 5000,
  rate: 6.8,
  months: 60,
  start: "",
  senior: false,
  tax: 0,
};

export const RD_SENIOR_EXTRA = 0.5;

/** Value of the account `t` months after the first instalment (before that month's instalment). */
export function rdValue(R: number, r: number, t: number, n: number) {
  let v = 0;
  for (let k = 0; k < Math.min(t, n); k++) v += R * Math.pow(1 + r / 4, (t - k) / 3);
  return v;
}

export function calcRd(s: RdInputs, start: Date): RdResult {
  const n = Math.max(1, Math.round(s.months));
  const rate = s.rate + (s.senior ? RD_SENIOR_EXTRA : 0);
  const r = rate / 100;
  const R = s.amt;
  const rows: RdRow[] = [];
  let prevT = 0, prevV = 0;
  for (let y = 1; prevT < n; y++) {
    const t = Math.min(12 * y, n);
    const v = rdValue(R, r, t, n);
    const deposited = R * (t - prevT);
    rows.push({ label: "Year " + y, to: addMonths(start, t), deposited, interest: v - prevV - deposited, close: v });
    prevT = t; prevV = v;
  }
  return { start, end: addMonths(start, n), rate, rows, inv: R * n, mat: prevV };
}
