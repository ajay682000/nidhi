"use client";

// PPF calculator state and the derived view, shared by every theme's UI.
// Inputs live in one small store (saved to localStorage), so the Minimal/Modern
// calculator and the 3D one always show the same numbers, even when both are mounted.

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  DEFAULTS, YEARLY_LIMIT, calcDates, calcSimple, fmtDate, fyLabel, fyStartOf,
  iso, parseDate, span, stdMaturity,
  type Extra, type Inputs,
} from "@/lib/ppf";
import { useIsDirty } from "@/lib/persist";

const KEY = "ppf-calc-v1";
export const PRESETS = { y: [150000, 100000, 50000, 12000], m: [12500, 10000, 5000, 1000] };

let state: Inputs = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();

function snapshot() {
  if (!loaded) {
    loaded = true;
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (v) state = { ...DEFAULTS, ...v, extras: Array.isArray(v.extras) ? v.extras : [] };
    } catch {}
  }
  return state;
}
function write(next: Inputs) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  subs.forEach((f) => f());
}
function resetStore() {
  loaded = true;
  state = DEFAULTS;
  try { localStorage.removeItem(KEY); } catch {}
  subs.forEach((f) => f());
}
function subscribe(cb: () => void) {
  subs.add(cb);
  return () => { subs.delete(cb); };
}

export function usePpf() {
  const s = useSyncExternalStore(subscribe, snapshot, () => DEFAULTS);
  const [picked, setPicked] = useState<number | null>(null);

  const set = (patch: Partial<Inputs>) => { write({ ...state, ...patch }); setPicked(null); };
  const reset = () => { resetStore(); setPicked(null); };
  const dirty = useIsDirty(s, DEFAULTS);
  const setExtra = (id: string, patch: Partial<Extra>) =>
    set({ extras: state.extras.map((e) => (e.id === id ? { ...e, ...patch } : e)) });

  const od = parseDate(s.open);
  const dated = !!od;

  const view = useMemo(() => {
    const od = parseDate(s.open);
    let md: Date | null = null, hint = "", bad = false;
    if (s.matMode === "tenure") {
      if (od) { md = stdMaturity(od, s.yrs); hint = `Worked out from the opening date and a ${s.yrs}-year tenure.`; }
      else hint = "Add an opening date to see the maturity date.";
    } else {
      md = parseDate(s.mat);
      if (!od) { hint = "Add an opening date to calculate up to this date."; bad = true; md = null; }
      else if (!md) { hint = "Pick the maturity date."; bad = true; }
      else if (md <= od) { hint = "Maturity must be after the opening date."; bad = true; md = null; }
      else {
        const base = stdMaturity(od, 15);
        if (md < base) { hint = `Earlier than the normal maturity of ${fmtDate(base)}. Closing early has conditions and may cost 1% interest.`; bad = true; }
        else {
          const ok = Array.from({ length: 8 }, (_, i) => +stdMaturity(od, 15 + 5 * i)).includes(+md);
          hint = ok ? "Matches a standard PPF maturity date." : `Standard dates are ${fmtDate(base)}, then every 5 years after.`;
        }
      }
    }
    const res = od && md ? calcDates(s, od, md) : calcSimple(s);
    const head = od && md ? `Maturity value on ${fmtDate(md)} · ${span(od, md)}` : `Maturity value after ${s.yrs} years`;
    const extOn = od && md ? md > stdMaturity(od, 15) : s.yrs > 15;

    const exStatus: Record<string, { t: string; bad: boolean }> = {};
    for (const e of s.extras) {
      let t = "", b = false;
      if (od && md) {
        const xd = parseDate(e.d);
        if (!xd) { t = "Pick a date."; b = true; }
        else if (xd < od || xd >= md) { t = "Outside the account period, not counted."; b = true; }
        else if (!s.ext && xd >= stdMaturity(od, 15)) { t = "Not counted: no deposits during this extension."; b = true; }
        else t = fyLabel(fyStartOf(xd)) + (xd.getDate() > 5 ? " · after the 5th, so no interest for that month" : "");
      } else {
        if (+e.y < 1 || +e.y > s.yrs) { t = "Outside the tenure, not counted."; b = true; }
        else if (+e.y > 15 && !s.ext) { t = "Not counted: no deposits during this extension."; b = true; }
      }
      exStatus[e.id] = { t, bad: b };
    }

    const yearly = s.mode === "y" ? s.amt : s.amt * 12;
    const over = res.rows.filter((o) => o.yd > YEARLY_LIMIT).map((o) => o.label);
    let warn = "";
    if (over.length)
      warn = `Over the ₹1,50,000 yearly limit in ${over.length > 3 ? over.slice(0, 3).join(", ") + " and " + (over.length - 3) + " more" : over.join(", ")}. The excess earns no interest, so the real figure will be lower.`;
    else if (yearly < 500 && yearly > 0) warn = "The minimum is ₹500 a year.";

    return { md, hint, bad, res, head, extOn, exStatus, warn };
  }, [s]);

  const { rows, inv, mat } = view.res;

  const switchMode = (mode: "y" | "m") => {
    if (mode === s.mode) return;
    set({ mode, amt: mode === "y" ? Math.min(YEARLY_LIMIT, s.amt * 12) : Math.round(s.amt / 12) });
  };
  const setOpen = (v: string) => {
    const nod = parseDate(v);
    // give date-less extras a matching date once an opening date exists
    const extras = nod
      ? s.extras.map((e) => (e.d ? e : { ...e, d: iso(new Date(fyStartOf(nod) + (+e.y || 1) - 1, 3 + (+e.m || 0), 1)) }))
      : s.extras;
    set({ open: v, extras });
  };
  const setMatMode = (matMode: "tenure" | "manual") => {
    if (matMode === "manual" && !s.mat && od) set({ matMode, mat: iso(stdMaturity(od, s.yrs)) });
    else set({ matMode });
  };
  const setYrs = (v: number) => {
    const n = Math.round(v / 5) * 5;
    if (n >= 15 && n <= 50) set({ yrs: n });
  };
  const setRate = (v: number) => { if (v > 0 && v <= 15) set({ rate: v }); };
  const addExtra = () =>
    set({
      extras: [...s.extras, {
        id: Date.now().toString(36),
        y: Math.min(5, s.yrs), m: 0,
        d: od ? iso(new Date(fyStartOf(od) + 5, 3, 1)) : "",
        amt: 50000,
      }],
    });
  const removeExtra = (id: string) => set({ extras: s.extras.filter((x) => x.id !== id) });

  // bar heights: total balance, split into deposits so far vs interest
  const bars = useMemo(() => {
    const out: { label: string; int: number; dep: number }[] = [];
    let cum = 0;
    for (const o of rows) {
      cum += o.yd;
      const h = mat ? (o.bal / mat) * 100 : 0;
      const dh = o.bal ? (Math.min(cum, o.bal) / o.bal) * 100 : 0;
      out.push({ label: o.label, int: (h * (100 - dh)) / 100, dep: (h * dh) / 100 });
    }
    return out;
  }, [rows, mat]);

  return {
    s, set, reset, dirty, setExtra, od, dated, view, rows, inv, mat, bars,
    picked, setPicked, pickedRow: picked != null ? rows[picked] ?? null : null,
    switchMode, setOpen, setMatMode, setYrs, setRate, addExtra, removeExtra,
  };
}
