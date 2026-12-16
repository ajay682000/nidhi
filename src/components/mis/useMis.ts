"use client";

// Post Office MIS state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { parseMonth } from "@/lib/emi";
import { MIS_DEFAULTS, MIS_MONTHS, calcMis } from "@/lib/mis";
import { persisted, useHydrated, useToday } from "@/lib/persist";

export const PRESETS = [100000, 300000, 500000, 900000, 1500000];
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

const useStore = persisted("mis-calc-v1", MIS_DEFAULTS);

export function useMis() {
  const [s, set, reset, dirty] = useStore();
  const today = useToday();
  const loaded = useHydrated();
  const thisMonth = useMemo(() => new Date(today.getFullYear(), today.getMonth(), 1), [today]);
  const res = useMemo(() => calcMis(s), [s]);
  const start = useMemo(() => parseMonth(s.start) || thisMonth, [s.start, thisMonth]);
  const first = addMonths(start, 1);
  const maturity = addMonths(start, MIS_MONTHS);
  return { s, set, reset, dirty, res, loaded, thisMonth, start, first, maturity };
}
