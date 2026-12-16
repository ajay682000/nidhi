"use client";

// Salary hike state and result, shared by every theme's UI.
// Inputs live in one small store (saved to localStorage), so the Minimal/Modern
// calculator and the 3D one always show the same numbers, even when both are mounted.

import { useMemo, useSyncExternalStore } from "react";
import { HIKE_DEFAULTS, calcHike, type HikeInputs, type HikeMode, type Period } from "@/lib/salary";
import { inr } from "@/lib/ppf";

const KEY = "salary-hike-v1";
export const PCTS = [5, 8, 10, 15, 20, 30];

export const signed = (n: number, digits = 2) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(digits) + "%";
export const signedInr = (n: number) => (n < 0 ? "−" : "+") + inr(Math.abs(n));

let state: HikeInputs = HIKE_DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();
function snapshot() {
  if (!loaded) {
    loaded = true;
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (v) state = { ...HIKE_DEFAULTS, ...v };
    } catch {}
  }
  return state;
}
function subscribe(cb: () => void) {
  subs.add(cb);
  return () => { subs.delete(cb); };
}
function write(next: HikeInputs) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  subs.forEach((f) => f());
}

export function useSalary() {
  const s = useSyncExternalStore(subscribe, snapshot, () => HIKE_DEFAULTS);
  const set = (patch: Partial<HikeInputs>) => write({ ...state, ...patch });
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

  return { s, set, res, per, switchMode, switchPeriod, down: res.inc < 0 };
}
