"use client";

// GST state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { GST_DEFAULTS, GST_SLABS, calcGst, type GstMode } from "@/lib/gst";
import { persisted } from "@/lib/persist";

export const fmtRate = (r: number) => (Number.isInteger(r) ? String(r) : String(+r.toFixed(3))) + "%";

const useStore = persisted("gst-calc-v1", GST_DEFAULTS);

export function useGst() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcGst(s), [s]);
  const half = fmtRate(s.rate / 2);
  const slab = GST_SLABS.find((x) => x.rate === s.rate);
  /** Switch between adding and removing GST, carrying the scenario across. */
  const switchMode = (mode: GstMode) => {
    if (mode === s.mode) return;
    set({ mode, amt: Math.round((mode === "remove" ? res.total : res.base) * 100) / 100 });
  };
  return { s, set, reset, dirty, res, half, slab, switchMode };
}
