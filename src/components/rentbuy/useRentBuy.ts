"use client";

// Rent vs buy state and result, shared by every theme's UI.

import { useMemo } from "react";
import { persisted } from "@/lib/persist";
import { RENTBUY_DEFAULTS, calcRentBuy } from "@/lib/rentbuy";
import { short } from "@/lib/ppf";

export const yrs = (n: number) => `${n} year${n === 1 ? "" : "s"}`;

const useStore = persisted("rent-vs-buy-v1", RENTBUY_DEFAULTS);

export function useRentBuy() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcRentBuy(s), [s]);
  const verdict = res.winner === "tie"
    ? { k: "About even", line: `After ${yrs(s.years)}, buying and renting leave you with about the same.` }
    : res.winner === "buy"
      ? { k: "Buying comes out ahead", line: `After ${yrs(s.years)}, buying leaves you ${short(res.gap)} better off.` }
      : { k: "Renting comes out ahead", line: `After ${yrs(s.years)}, renting and investing leaves you ${short(-res.gap)} better off.` };
  const breakLine = res.breakEven === null
    ? `Buying doesn't catch up within ${yrs(s.years)}.`
    : res.breakEven <= 1 ? "Buying is ahead from the first year." : `Buying pulls ahead in year ${res.breakEven}.`;
  return { s, set, reset, dirty, res, verdict, breakLine };
}
