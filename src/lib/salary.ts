// Salary hike helpers. Two ways in:
// - "pct": current salary + hike %  → new salary
// - "amt": current salary + new salary → hike %

export type HikeMode = "pct" | "amt";
export type Period = "y" | "m";

export type HikeInputs = {
  mode: HikeMode;
  period: Period;
  cur: number;
  pct: number;
  next: number;
  inflation: number;
};

export type HikeResult = {
  cur: number; // in the chosen period
  next: number;
  pct: number;
  inc: number;
  yearlyCur: number;
  yearlyNext: number;
  realPct: number; // hike after inflation
  valid: boolean;
  projection: { year: number; salary: number; monthly: number }[];
};

export const HIKE_DEFAULTS: HikeInputs = {
  mode: "pct",
  period: "y",
  cur: 1200000,
  pct: 10,
  next: 1320000,
  inflation: 5,
};

export function calcHike(s: HikeInputs, years = 5): HikeResult {
  const cur = Math.max(0, s.cur);
  const next = s.mode === "pct" ? cur * (1 + s.pct / 100) : Math.max(0, s.next);
  const pct = s.mode === "pct" ? s.pct : cur > 0 ? ((next - cur) / cur) * 100 : 0;
  const k = s.period === "y" ? 1 : 12;
  const yearlyCur = cur * k, yearlyNext = next * k;
  const realPct = ((1 + pct / 100) / (1 + s.inflation / 100) - 1) * 100;
  const projection = Array.from({ length: years }, (_, i) => {
    const salary = yearlyCur * Math.pow(1 + pct / 100, i + 1);
    return { year: i + 1, salary, monthly: salary / 12 };
  });
  return { cur, next, pct, inc: next - cur, yearlyCur, yearlyNext, realPct, valid: cur > 0, projection };
}
