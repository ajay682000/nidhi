"use client";

// HRA state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { HRA_DEFAULTS, calcHra, type Period } from "@/lib/hra";
import { inr } from "@/lib/ppf";
import { persisted } from "@/lib/persist";

export const SLABS = [5, 20, 30];

const useStore = persisted("hra-calc-v1", HRA_DEFAULTS);

export function useHra() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcHra(s), [s]);
  const per = s.period === "m" ? "a month" : "a year";
  const spanText = s.period === "m" ? (s.months === 12 ? "for the year" : `for ${s.months} months`) : "for the year";

  const switchPeriod = (period: Period) => {
    if (period === s.period) return;
    const f = period === "y" ? s.months : 1 / 12;
    const r = (v: number) => Math.round(v * f);
    set({ period, basic: r(s.basic), da: r(s.da), hra: r(s.hra), rent: r(s.rent), months: period === "m" ? 12 : s.months });
  };

  // what to tell the user about their rent
  const tip = (() => {
    if (res.hraY === 0) return "You haven't entered any HRA. Without HRA in your salary, look at section 80GG instead, which allows up to ₹60,000 a year for rent.";
    if (res.limiting === "rent") {
      const gap = res.bestRent - res.rentY;
      return `Your rent is what limits the exemption. Paying up to ${inr(gap / (s.period === "m" ? s.months : 1))} more ${per} in rent would raise it, until the exemption reaches ${inr(res.maxExempt)}.`;
    }
    if (res.limiting === "hra") return "You're getting the full HRA exempted. Paying more rent won't increase the exemption.";
    return `The ${res.metro ? "50%" : "40%"} of salary limit applies. More rent won't increase the exemption; a higher basic salary would.`;
  })();

  return { s, set, reset, dirty, res, per, spanText, switchPeriod, tip };
}
