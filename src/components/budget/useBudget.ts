"use client";

// Budget state, result and wording, shared by every theme's UI.

import { useMemo } from "react";
import { persisted } from "@/lib/persist";
import { BUDGET_DEFAULTS, EMERGENCY_MONTHS, calcBudget, type Bucket } from "@/lib/budget";
import { inr } from "@/lib/ppf";

export const INCOME_PRESETS = [30000, 50000, 80000, 150000];
export const GOAL_PRESETS = [500000, 1000000, 2500000, 10000000];
export const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
export const yrs = (n: number) => `${n} year${n === 1 ? "" : "s"}`;

/** 27 → "2 years 3 months" */
export const span = (m: number) => {
  const y = Math.floor(m / 12), r = m % 12;
  const mo = `${r} month${r === 1 ? "" : "s"}`;
  return y === 0 ? mo : r === 0 ? yrs(y) : `${yrs(y)} ${mo}`;
};

/** How a bucket compares with its target. */
export const versus = (b: Bucket) => {
  const d = b.amount - b.target;
  if (Math.abs(d) < 0.5) return "right on target";
  if (b.id === "save") return d > 0 ? `${inr(d)} above target` : `${inr(-d)} short of target`;
  return d > 0 ? `${inr(d)} over the limit` : `${inr(-d)} under the limit`;
};

const reach = (m: number | null) => (m === null ? "Not at this pace" : m === 0 ? "Already there" : `In ${span(m)}`);

const useStore = persisted("budget-v1", BUDGET_DEFAULTS);

export function useBudget() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcBudget(s), [s]);
  const over = res.save < 0;
  const [needs, wants, save] = res.buckets;

  let line: string;
  if (over) {
    line = s.saved <= 0 ? "You spend more than you earn, with no savings to cover it."
      : res.lasts === null ? "You spend more than you earn, but the return on your savings covers the gap."
      : res.lasts === 0 ? "You spend more than you earn, and your savings won't cover even one month of it."
      : `You spend more than you earn. Your savings can cover the gap for ${span(res.lasts)}.`;
  } else if (save.ok) {
    line = `That's ${pct(save.share)} of your income, at or above your ${pct(save.targetShare)} target.`;
  } else {
    // point at whichever kind of spending is further over its limit
    const worst = needs.amount - needs.target >= wants.amount - wants.target ? needs : wants;
    line = `That's ${pct(save.share)} of your income. To reach ${pct(save.targetShare)}, find ${inr(save.target - save.amount)} more a month, starting with your ${worst.label.toLowerCase()}.`;
  }

  return {
    s, set, reset, dirty, res, over,
    head: { k: over ? "Overspent each month" : "Left to save each month", v: Math.abs(res.save), line },
    emergencyText: reach(res.emergencyIn),
    goalText: reach(res.goalIn),
    coveredText: res.covered === null ? "No needs entered" : `${res.covered.toFixed(1)} of ${EMERGENCY_MONTHS} months covered now`,
  };
}
