"use client";

// SIP state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { SIP_DEFAULTS, calcSip } from "@/lib/sip";
import { persisted } from "@/lib/persist";

export const AMOUNTS = [1000, 5000, 10000, 25000, 50000];
export const RETURNS = [
  { label: "Debt ~7%", v: 7 },
  { label: "Hybrid ~10%", v: 10 },
  { label: "Equity ~12%", v: 12 },
];

const useStore = persisted("sip-calc-v1", SIP_DEFAULTS);

export function useSip() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcSip(s), [s]);
  const level = useMemo(() => (s.stepUp > 0 ? calcSip({ ...s, stepUp: 0 }) : null), [s]);
  return { s, set, reset, dirty, res, level };
}
