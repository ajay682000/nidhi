"use client";

// Simple and compound interest state and result, shared by every theme's UI.

import { useMemo } from "react";
import { persisted } from "@/lib/persist";
import { INTEREST_DEFAULTS, calcInterest, FREQS, type InterestMode } from "@/lib/interest";

export const RATE_PRESETS = [6, 7.5, 9, 12];
export const pct = (v: number, d = 2) => `${(v * 100).toFixed(d)}%`;
export const yrsOf = (y: number | null) => (y === null ? "never" : y >= 100 ? "100+ years" : `${y.toFixed(1)} years`);

const useStore = persisted("interest-v1", INTEREST_DEFAULTS);

export function useInterest() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcInterest(s), [s]);
  const setMode = (mode: InterestMode) => set({ mode });
  const freq = FREQS.find((f) => f.f === s.freq) ?? FREQS[0];
  const ci = s.mode === "ci";
  const head = {
    total: ci ? res.ciTotal : res.siTotal,
    interest: ci ? res.ci : res.si,
  };
  return { s, set, reset, dirty, res, setMode, freq, ci, head };
}
