"use client";

// NPS state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { NPS_DEFAULTS, calcNps } from "@/lib/nps";
import { persisted } from "@/lib/persist";

export const RETURNS = [8, 10, 12];

const useStore = persisted("nps-calc-v1", NPS_DEFAULTS);

export function useNps() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcNps(s), [s]);
  return { s, set, reset, dirty, res };
}
