"use client";

// Inflation state and result, shared by every theme's UI.

import { useMemo } from "react";
import { persisted } from "@/lib/persist";
import { INFL_DEFAULTS, calcInflation, type InflMode } from "@/lib/inflation";

export const YEAR_PRESETS = [5, 10, 20, 30];
export const AMOUNT_PRESETS = [10000, 100000, 1000000, 10000000];
export const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
export const yrs = (n: number) => `${n} year${n === 1 ? "" : "s"}`;

const useStore = persisted("inflation-v1", INFL_DEFAULTS);

export function useInflation() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcInflation(s), [s]);
  const setMode = (mode: InflMode) => set({ mode });
  // the headline figure and how to say it, for either mode
  const head = s.mode === "cost"
    ? { k: `Will cost in ${yrs(s.years)}`, v: res.future, line: `${(res.factor).toFixed(2)}× today's price` }
    : { k: "Worth in today's money", v: res.today, line: `${pct(res.lostPct)} of its buying power gone` };
  return { s, set, reset, dirty, res, setMode, head };
}
