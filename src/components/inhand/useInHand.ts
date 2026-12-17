"use client";

// In-hand salary state and result, shared by every theme's UI.
// Inputs live in one small saved store, so the Minimal/Modern calculator and the
// 3D one always show the same numbers, even when both are mounted.

import { useMemo } from "react";
import { persisted } from "@/lib/persist";
import { INHAND_DEFAULTS, PT_MAX_YEAR, calcInHand, type BasicMode, type PtPeriod } from "@/lib/inhand";
import { inr } from "@/lib/ppf";

export const CTCS = [600000, 1000000, 1500000, 2500000, 5000000];
export const BASICS = [30, 40, 50];
export const BASIC_MODES: { id: BasicMode; label: string }[] = [
  { id: "pct", label: "% of CTC" },
  { id: "m", label: "₹ a month" },
  { id: "y", label: "₹ a year" },
];
export const PF_OPTIONS = [
  { id: "full", label: "12% of basic", hint: "the usual" },
  { id: "cap", label: "12% of ₹15,000", hint: "₹1,800 a month" },
  { id: "none", label: "No PF", hint: "" },
] as const;

/** Colours for each slice of the CTC, by part key, shared by every theme. */
export const PART_COLORS: Record<string, string> = {
  inhand: "var(--ih-inhand)",
  bonus: "var(--ih-bonus)",
  tax: "var(--ih-tax)",
  pf: "var(--ih-pf)",
  gratuity: "var(--ih-grat)",
  pt: "var(--ih-pt)",
};

const useStore = persisted("inhand-salary-v1", INHAND_DEFAULTS);

export function useInHand() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcInHand(s), [s]);
  const gain = Math.abs(res.other.yearly - res.take.yearly);
  const regimeTip =
    gain < 1
      ? "Both regimes leave you the same take-home."
      : res.better === s.regime
        ? `The ${s.regime} regime suits you: about ${inr(gain)} a year more than the ${res.other.regime} one.`
        : `Switch to the ${res.other.regime} regime and you'd take home about ${inr(gain)} a year (${inr(gain / 12)} a month) more.`;
  const parts = res.parts.filter((p) => p.amount > 0.5);

  // switching how a value is entered keeps the same basic / professional tax
  const switchBasic = (basicMode: BasicMode) => {
    if (basicMode === s.basicMode) return;
    if (basicMode === "pct") set({ basicMode, basicPct: res.ctc ? Math.round((res.basic / res.ctc) * 1000) / 10 : s.basicPct });
    else set({ basicMode, basicAmt: Math.round(basicMode === "m" ? res.basic / 12 : res.basic) });
  };
  const switchPt = (ptPeriod: PtPeriod) => {
    if (ptPeriod === s.ptPeriod) return;
    set({ ptPeriod, pt: ptPeriod === "y" ? Math.min(PT_MAX_YEAR, s.pt * 12) : Math.round(s.pt / 12) });
  };
  const basicShare = res.ctc ? (res.basic / res.ctc) * 100 : 0;
  const ptMax = s.ptPeriod === "y" ? PT_MAX_YEAR : 300;

  return { s, set, reset, dirty, res, gain, regimeTip, parts, switchBasic, switchPt, basicShare, ptMax };
}
