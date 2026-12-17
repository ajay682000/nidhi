// Inflation: what money costs, or is worth, after some years of rising prices.
// Prices compound once a year at the inflation rate.
//   cost:  what something that costs A today will cost in n years   A × (1 + r)^n
//   worth: what A received n years from now is worth in today's money A ÷ (1 + r)^n

export type InflMode = "cost" | "worth";

export type InflInputs = {
  mode: InflMode;
  amount: number;
  rate: number; // % a year
  years: number;
};

export const INFL_DEFAULTS: InflInputs = { mode: "cost", amount: 100000, rate: 6, years: 10 };

export type InflRow = {
  year: number;
  cost: number; // what today's amount costs by then
  worth: number; // what the amount, received then, is worth today
};

export type InflResult = {
  rows: InflRow[];
  factor: number; // (1 + r)^n
  future: number; // cost mode: the future price
  today: number; // worth mode: the value in today's money
  change: number; // cost: how much more it costs; worth: how much value is lost
  lostPct: number; // share of buying power lost over the period, 0–1
  doubling: number | null; // years for prices to double
  valid: boolean;
};

export const RATE_PRESETS = [
  { rate: 4, label: "4%", hint: "RBI's target" },
  { rate: 6, label: "6%", hint: "Recent average" },
  { rate: 8, label: "8%", hint: "Health care" },
  { rate: 10, label: "10%", hint: "Education" },
];

export function calcInflation(s: InflInputs): InflResult {
  const r = Math.max(0, s.rate || 0) / 100;
  const n = Math.max(0, Math.min(60, Math.round(s.years || 0)));
  const a = Math.max(0, s.amount || 0);
  const factor = Math.pow(1 + r, n);
  const rows: InflRow[] = [];
  for (let y = 1; y <= n; y++) {
    const f = Math.pow(1 + r, y);
    rows.push({ year: y, cost: a * f, worth: a / f });
  }
  const future = a * factor;
  const today = a / factor;
  return {
    rows,
    factor,
    future,
    today,
    change: s.mode === "cost" ? future - a : a - today,
    lostPct: 1 - 1 / factor,
    doubling: r > 0 ? Math.log(2) / Math.log(1 + r) : null,
    valid: a > 0 && n > 0,
  };
}
