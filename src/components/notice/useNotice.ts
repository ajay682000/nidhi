"use client";

// Notice period state and result, shared by every theme's UI.
// The resignation date is saved as text; "" means today, so a fresh visit always starts from today.

import { useMemo } from "react";
import { persisted, useHydrated, useToday } from "@/lib/persist";
import { NOTICE_DEFAULTS, calcNotice, type NoticeUnit } from "@/lib/notice";
import { fmtDate, iso, parseDate } from "@/lib/ppf";

export const PRESETS: Record<NoticeUnit, number[]> = { d: [15, 30, 60, 90], m: [1, 2, 3] };
export const BASES = [30, 26];

export const plural = (n: number, w: string) => `${n.toLocaleString("en-IN")} ${w}${n === 1 ? "" : "s"}`;
/** "Fri, 13 Mar 2026" */
export const longDate = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const useStore = persisted("notice-period-v1", NOTICE_DEFAULTS);

export function useNotice() {
  const [s, set, reset, dirty] = useStore();
  const today = useToday();
  const loaded = useHydrated();
  const resign = useMemo(() => parseDate(s.resign) || today, [s.resign, today]);
  const res = useMemo(() => calcNotice(s, resign, today), [s, resign, today]);
  const resignValue = s.resign || (loaded ? iso(today) : "");

  // days ↔ months at 30 days a month, so switching keeps roughly the same notice
  const switchUnit = (unit: NoticeUnit) => {
    if (unit === s.unit) return;
    set({ unit, n: unit === "m" ? Math.max(1, Math.round(s.n / 30)) : s.n * 30 });
  };
  const per = s.unit === "d" ? "day" : "month";

  // the line that says where you stand today
  const status = !loaded ? "" : res.daysLeft === 0
    ? `Your last working day, ${fmtDate(res.lwd)}, has passed.`
    : res.served === 0
      ? `Your notice hasn't started yet. ${plural(res.daysLeft, "day")} to go, counting the last one.`
      : `${plural(res.served, "day")} of notice done, ${plural(res.daysLeft, "day")} to go, counting today.`;

  return { s, set, reset, dirty, today, loaded, res, resignValue, switchUnit, per, status };
}
