"use client";

// CAGR state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { CAGR_DEFAULTS, calcCagr, type CagrMode } from "@/lib/cagr";
import { persisted } from "@/lib/persist";

export const pct = (f: number, d = 2) => `${f >= 0 ? "+" : "−"}${Math.abs(f * 100).toFixed(d)}%`;
export const MODES: [CagrMode, string, string][] = [
  ["rate", "Find CAGR", "from start and end values"],
  ["end", "Find final value", "from a growth rate"],
  ["time", "Find time", "to reach a target"],
];

const useStore = persisted("cagr-calc-v1", CAGR_DEFAULTS);

export function useCagr() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcCagr(s), [s]);
  return { s, set, reset, dirty, res };
}
