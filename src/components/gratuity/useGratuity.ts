"use client";

// Gratuity state and the derived result, shared by every theme's UI.

import { useMemo } from "react";
import { parseDate } from "@/lib/ppf";
import { GRATUITY_CAP, GRATUITY_DEFAULTS, calcGratuity } from "@/lib/gratuity";
import { persisted, useHydrated, useToday } from "@/lib/persist";

export const MILESTONES = [5, 10, 15, 20, 25, 30];
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

const useStore = persisted("gratuity-calc-v1", GRATUITY_DEFAULTS);

export function useGratuity() {
  const [s, set, reset, dirty] = useStore();
  const today = useToday();
  const loaded = useHydrated();
  const join = useMemo(() => parseDate(s.join) || today, [s.join, today]);
  const leave = useMemo(() => parseDate(s.leave) || today, [s.leave, today]);
  const view = useMemo(() => {
    const bad = leave <= join;
    const res = calcGratuity(s, join, leave);
    // what it grows to at the same pay
    const perYear = res.wages * (s.covered || s.type === "fixed" ? 15 / 26 : 15 / 30);
    const miles = MILESTONES.map((y) => ({ y, amt: Math.min(GRATUITY_CAP, perYear * y), capped: perYear * y > GRATUITY_CAP }));
    return { res, bad, perYear, miles };
  }, [s, join, leave]);
  return { s, set, reset, dirty, today, loaded, join, leave, view };
}
