"use client";

// Sukanya Samriddhi state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { short } from "@/lib/ppf";
import { DEPOSIT_YEARS, SSY_DEFAULTS, SSY_MAX, TERM_YEARS, calcSsy, type SsyFreq } from "@/lib/ssy";
import { persisted } from "@/lib/persist";

export const PRESETS: Record<SsyFreq, number[]> = { yearly: [12000, 50000, 100000, 150000], monthly: [1000, 2500, 5000, 12500] };

const useStore = persisted("ssy-calc-v1", SSY_DEFAULTS);

export function useSsy() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcSsy(s), [s]);
  const fy = (y: number) => res.rows[y - 1]?.fy ?? "";

  /** Switch yearly ↔ monthly, carrying the amount across. */
  const setFreq = (f: SsyFreq) => {
    if (f === s.freq) return;
    set({ freq: f, amount: f === "monthly" ? Math.round(Math.min(s.amount, SSY_MAX) / 12) : Math.min(SSY_MAX, s.amount * 12) });
  };

  const steps = [
    { tag: "Open", year: 1, age: s.age, when: `FY ${fy(1)}`, text: "Account opened. First deposit." },
    { tag: "Last deposit", year: DEPOSIT_YEARS, age: s.age + DEPOSIT_YEARS - 1, when: `FY ${fy(DEPOSIT_YEARS)}`, text: `Balance ${short(res.rows[DEPOSIT_YEARS - 1].balance)}. Interest keeps adding after this.` },
    ...(res.withdraw18 ? [{ tag: "Education", year: 18 - s.age, age: 18, when: `FY ${res.withdraw18.fy}`, text: `Can take out up to ${short(res.withdraw18.amount)} (50%) for higher studies.` }] : []),
    { tag: "Maturity", year: TERM_YEARS, age: s.age + TERM_YEARS, when: `FY ${fy(TERM_YEARS)}`, text: `Receives ${short(res.maturity)}, all tax-free.` },
  ];

  return { s, set, reset, dirty, res, fy, setFreq, steps };
}
