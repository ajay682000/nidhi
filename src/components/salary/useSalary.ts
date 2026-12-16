"use client";

// Salary hike state and result, shared by every theme's UI.
// Inputs live in one small store (saved to localStorage), so the Minimal/Modern
// calculator and the 3D one always show the same numbers, even when both are mounted.

import { useMemo } from "react";
import { persisted } from "@/lib/persist";
import { HIKE_DEFAULTS, calcHike, type HikeMode, type Period } from "@/lib/salary";
import { inr } from "@/lib/ppf";

const KEY = "salary-hike-v1";
export const PCTS = [5, 8, 10, 15, 20, 30];

export const signed = (n: number, digits = 2) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(digits) + "%";
export const signedInr = (n: number) => (n < 0 ? "−" : "+") + inr(Math.abs(n));

const useStore = persisted(KEY, HIKE_DEFAULTS);

export function useSalary() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcHike(s), [s]);
  const per = s.period === "y" ? "a year" : "a month";

  // keep the other mode's field in step so switching shows the same scenario
  const switchMode = (mode: HikeMode) => {
    if (mode === s.mode) return;
    if (mode === "amt") set({ mode, next: Math.round(res.next) });
    else set({ mode, pct: Math.round(res.pct * 100) / 100 });
  };
  const switchPeriod = (period: Period) => {
    if (period === s.period) return;
    const f = period === "m" ? 1 / 12 : 12;
    set({ period, cur: Math.round(s.cur * f), next: Math.round(s.next * f) });
  };

  return { s, set, reset, dirty, res, per, switchMode, switchPeriod, down: res.inc < 0 };
}
