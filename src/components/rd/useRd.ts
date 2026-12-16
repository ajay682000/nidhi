"use client";

// RD calculator state and the derived view, shared by every theme's UI.

import { useMemo } from "react";
import { parseDate } from "@/lib/ppf";
import { TDS_LIMIT } from "@/lib/fd";
import { RD_DEFAULTS, calcRd } from "@/lib/rd";
import { persisted, useHydrated, useToday } from "@/lib/persist";

export const AMOUNTS = [1000, 2000, 5000, 10000, 25000];
export const TENURES = [12, 24, 36, 60, 120];
export const SLABS = [0, 5, 10, 15, 20, 30];
export const MIN_MONTHS = 6;
export const MAX_MONTHS = 120;

export const tenureText = (n: number) => {
  const y = Math.floor(n / 12), m = n % 12;
  return [y ? y + (y === 1 ? " year" : " years") : "", m ? m + (m === 1 ? " month" : " months") : ""].filter(Boolean).join(" ") || "0 months";
};

const useStore = persisted("rd-calc-v1", RD_DEFAULTS);

export function useRd() {
  const [s, set, reset, dirty] = useStore();
  const today = useToday();
  const loaded = useHydrated();
  const setMonths = (v: number) => { const n = Math.round(v); if (n >= MIN_MONTHS && n <= MAX_MONTHS) set({ months: n }); };
  const start = useMemo(() => parseDate(s.start) || today, [s.start, today]);

  const view = useMemo(() => {
    const res = calcRd(s, start);
    const interest = res.mat - res.inv;
    const limit = s.senior ? TDS_LIMIT.senior : TDS_LIMIT.normal;
    const tdsRows = res.rows.filter((o) => o.interest > limit).map((o) => o.label);
    let warn = "";
    if (s.amt < 100) warn = "Most banks need at least ₹100 a month.";
    else if (s.months % 3) warn = "Many banks only allow RD tenures in multiples of 3 months.";
    return { res, interest, afterTax: interest * (1 - s.tax / 100), tdsRows, limit, warn };
  }, [s, start]);

  const { res, interest } = view;
  const depPct = res.mat ? (res.inv / res.mat) * 100 : 100;
  return { s, set, reset, dirty, setMonths, today, loaded, start, view, res, interest, depPct };
}
