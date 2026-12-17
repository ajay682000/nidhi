"use client";

// TDS state and result, shared by every theme's UI.

import { useMemo } from "react";
import { persisted } from "@/lib/persist";
import { TDS_DEFAULTS, calcTds, kindOf, KINDS, GROUPS } from "@/lib/tds";

const useStore = persisted("tds-v1", TDS_DEFAULTS);

export const fmtPct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
export const GROUPED = GROUPS.map((g) => ({ ...g, kinds: KINDS.filter((k) => k.group === g.id) }));

/** Labels for the amount field, which means something different for each kind of payment. */
export function amountLabel(basis: string) {
  switch (basis) {
    case "year": return { label: "Total paid in the year", hint: "by this payer, this financial year" };
    case "txn": return { label: "Amount won", hint: "this single win" };
    case "month": return { label: "Monthly rent", hint: "a month" };
    case "contract": return { label: "This bill", hint: "the single payment" };
    default: return { label: "Price you're paying", hint: "the sale agreement value" };
  }
}

export function useTds() {
  const [s, set, reset, dirty] = useStore();
  const res = useMemo(() => calcTds(s), [s]);
  const kind = res.kind;
  // switching payment type starts from a sensible example amount
  const pick = (id: string) => {
    if (id === s.kind) return;
    const k = kindOf(id);
    set({ kind: id, amount: k.example, total: 0, form15: false });
  };
  const lab = amountLabel(kind.basis);
  return { s, set, reset, dirty, res, kind, pick, lab };
}
