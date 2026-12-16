"use client";

// Income tax state and both regimes' results, shared by every theme's UI.

import { useMemo } from "react";
import { LIMITS, TAX_DEFAULTS, breakEvenDeductions, calcTax, type Age } from "@/lib/tax";
import { persisted } from "@/lib/persist";

export const AGES: { v: Age; label: string }[] = [
  { v: "lt60", label: "Under 60" },
  { v: "60to80", label: "60 to 79" },
  { v: "80plus", label: "80+" },
];

const useStore = persisted("tax-calc-v1", TAX_DEFAULTS);

export function useTax() {
  const [s, set, reset, dirty] = useStore();
  const view = useMemo(() => {
    const nw = calcTax(s, "new"), old = calcTax(s, "old");
    return {
      nw, old, diff: Math.abs(nw.total - old.total), best: (nw.total <= old.total ? "new" : "old") as "new" | "old",
      be: breakEvenDeductions(s),
    };
  }, [s]);
  const oldDedNow = s.hra + Math.min(s.c80, LIMITS.c80) + Math.min(s.d80, LIMITS.d80) + Math.min(s.nps1b, LIMITS.nps1b) + Math.min(s.homeInt, LIMITS.homeInt) + s.otherDed;
  return { s, set, reset, dirty, view, oldDedNow };
}
