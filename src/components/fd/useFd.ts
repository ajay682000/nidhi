"use client";

// FD calculator state and the derived view, shared by every theme's UI.
// Inputs live in one small store (saved to localStorage), so the Minimal/Modern
// calculator and the 3D one always show the same numbers, even when both are mounted.

import { useMemo, useSyncExternalStore } from "react";
import { parseDate } from "@/lib/ppf";
import { FD_DEFAULTS, TDS_LIMIT, calcFd, daysBetween, fdEnd, type Comp, type FdInputs, type Payout } from "@/lib/fd";

const KEY = "fd-calc-v1";
const FALLBACK_TODAY = new Date(2026, 0, 1); // the server's stand-in; the real date replaces it after hydration

export const AMOUNTS = [50000, 100000, 500000, 1000000];
export const TENURES: { label: string; y: number; m: number; d: number }[] = [
  { label: "6 months", y: 0, m: 6, d: 0 },
  { label: "1 year", y: 1, m: 0, d: 0 },
  { label: "3 years", y: 3, m: 0, d: 0 },
  { label: "5 years", y: 5, m: 0, d: 0 },
  { label: "10 years", y: 10, m: 0, d: 0 },
];
export const PAYOUTS: { v: Payout; label: string }[] = [
  { v: "cum", label: "At maturity" },
  { v: "m", label: "Monthly" },
  { v: "q", label: "Quarterly" },
  { v: "h", label: "Half-yearly" },
  { v: "y", label: "Yearly" },
];
export const COMPS: { v: Comp; label: string }[] = [
  { v: 4, label: "Quarterly" },
  { v: 12, label: "Monthly" },
  { v: 2, label: "Half-yearly" },
  { v: 1, label: "Yearly" },
];
export const SLABS = [0, 5, 10, 15, 20, 30];
export const PAY_WORD: Record<Exclude<Payout, "cum">, string> = { m: "month", q: "quarter", h: "half-year", y: "year" };

let state: FdInputs = FD_DEFAULTS;
let loadedStore = false;
const subs = new Set<() => void>();
function snapshot() {
  if (!loadedStore) {
    loadedStore = true;
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (v) state = { ...FD_DEFAULTS, ...v };
    } catch {}
  }
  return state;
}
function subscribe(cb: () => void) {
  subs.add(cb);
  return () => { subs.delete(cb); };
}
function write(next: FdInputs) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  subs.forEach((f) => f());
}

let todayCache: Date | null = null;
const getToday = () => {
  if (!todayCache) { const t = new Date(); todayCache = new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  return todayCache;
};
const never = () => () => {};

export function useFd() {
  const s = useSyncExternalStore(subscribe, snapshot, () => FD_DEFAULTS);
  const today = useSyncExternalStore(never, getToday, () => FALLBACK_TODAY);
  // false while hydrating, so dates that depend on "today" render only on the client
  const loaded = useSyncExternalStore(never, () => true, () => false);

  const set = (patch: Partial<FdInputs>) => write({ ...state, ...patch });
  const start = useMemo(() => parseDate(s.start) || today, [s.start, today]);

  const view = useMemo(() => {
    const days = daysBetween(start, fdEnd(start, s));
    let err = "";
    if (s.amt <= 0) err = "Enter the amount you want to deposit.";
    else if (days < 7) err = "An FD has to run for at least 7 days.";
    else if (days > 3653) err = "Most banks cap FDs at 10 years. The figures below go past that.";
    const res = calcFd(s, start);
    const limit = s.senior ? TDS_LIMIT.senior : TDS_LIMIT.normal;
    const tdsRows = res.rows.filter((o) => o.interest > limit).map((o) => o.label);
    const afterTax = res.interest * (1 - s.tax / 100);
    return { res, err, tdsRows, limit, afterTax };
  }, [s, start]);

  const { res } = view;
  const cum = s.payout === "cum";
  const pPct = s.amt + res.interest > 0 ? (s.amt / (s.amt + res.interest)) * 100 : 100;
  const tenureMatch = (t: (typeof TENURES)[number]) => +s.y === t.y && +s.m === t.m && +s.d === t.d;

  return { s, set, today, loaded, start, view, res, cum, pPct, tenureMatch };
}
