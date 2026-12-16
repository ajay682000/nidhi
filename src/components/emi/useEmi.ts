"use client";

// Loan EMI and No Cost EMI state, shared by every theme's UI.

import { useMemo, useSyncExternalStore } from "react";
import { EMI_DEFAULTS, NOCOST_DEFAULTS, calcEmi, calcNoCost, parseMonth } from "@/lib/emi";
import { persisted, useHydrated, useToday } from "@/lib/persist";

export const plural = (n: number, w: string) => n + " " + w + (n === 1 ? "" : "s");
export const monthsText = (n: number) => {
  const y = Math.floor(n / 12), m = n % 12;
  return [y ? plural(y, "year") : "", m ? plural(m, "month") : ""].filter(Boolean).join(" ") || "0 months";
};

const useStore = persisted("emi-calc-v1", EMI_DEFAULTS);
const useNoCostStore = persisted("emi-nocost-v1", NOCOST_DEFAULTS);

export function useEmi() {
  const [s, set, reset, dirty] = useStore();
  const today = useToday();
  const loaded = useHydrated();
  const thisMonth = useMemo(() => new Date(today.getFullYear(), today.getMonth(), 1), [today]);
  const start = useMemo(() => parseMonth(s.start) || thisMonth, [s.start, thisMonth]);
  const view = useMemo(() => {
    const res = calcEmi(s, start);
    const base = s.extra > 0 ? calcEmi(s, start, 0) : res;
    return { res, base, saved: base.interest - res.interest, cut: base.months.length - res.months.length };
  }, [s, start]);
  return { s, set, reset, dirty, loaded, thisMonth, start, view };
}

export function useNoCost() {
  const [s, set, reset, dirty] = useNoCostStore();
  const res = useMemo(() => calcNoCost(s), [s]);
  return { s, set, reset, dirty, res };
}

// Which calculator the EMI page shows: the loan or No Cost EMI. Saved as a plain string.
export type EmiMode = "loan" | "nocost";
const MODE_KEY = "emi-mode-v1";
const modeSubs = new Set<() => void>();
let modeCache: EmiMode | null = null;
const getMode = (): EmiMode => {
  if (!modeCache) { try { modeCache = localStorage.getItem(MODE_KEY) === "nocost" ? "nocost" : "loan"; } catch { modeCache = "loan"; } }
  return modeCache;
};
const subMode = (cb: () => void) => { modeSubs.add(cb); return () => { modeSubs.delete(cb); }; };
export function useEmiMode() {
  const mode = useSyncExternalStore(subMode, getMode, () => "loan" as EmiMode);
  const setMode = (m: EmiMode) => {
    modeCache = m;
    try { localStorage.setItem(MODE_KEY, m); } catch {}
    modeSubs.forEach((f) => f());
  };
  return [mode, setMode] as const;
}
