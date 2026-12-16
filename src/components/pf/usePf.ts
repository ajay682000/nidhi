"use client";

// PF state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { PF_DEFAULTS, calcPf } from "@/lib/pf";
import { persisted } from "@/lib/persist";

const useStore = persisted("pf-calc-v1", PF_DEFAULTS);

export function usePf() {
  const [s, set] = useStore();
  const res = useMemo(() => calcPf(s), [s]);
  return { s, set, res };
}
