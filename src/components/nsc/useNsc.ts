"use client";

// NSC state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { parseDate } from "@/lib/ppf";
import { addMonths } from "@/lib/fd";
import { NSC_DEFAULTS, NSC_TERM, calcNsc } from "@/lib/nsc";
import { persisted, useHydrated, useToday } from "@/lib/persist";

export const PRESETS = [10000, 50000, 100000, 150000, 500000];
export const SLABS = [0, 5, 10, 15, 20, 25, 30];

const useStore = persisted("nsc-calc-v1", NSC_DEFAULTS);

export function useNsc() {
  const [s, set, reset, dirty] = useStore();
  const today = useToday();
  const loaded = useHydrated();
  const res = useMemo(() => calcNsc(s), [s]);
  const bought = useMemo(() => parseDate(s.purchase) || today, [s.purchase, today]);
  const matures = addMonths(bought, NSC_TERM * 12);
  const better: "old" | "new" = res.oldRegime.net >= res.newRegime.net ? "old" : "new";
  return { s, set, reset, dirty, res, today, loaded, bought, matures, better };
}
