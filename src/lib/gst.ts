// GST helpers.
//   Add GST:    tax = base × rate ÷ 100,             total = base + tax
//   Remove GST: base = total × 100 ÷ (100 + rate),   tax = total − base
// Within a state the tax splits equally into CGST + SGST; between states it is IGST.

export type GstMode = "add" | "remove";
export type Supply = "intra" | "inter";

export type GstInputs = {
  mode: GstMode;
  amt: number;
  rate: number;
  supply: Supply;
};

export type GstResult = { base: number; tax: number; total: number; cgst: number; sgst: number; igst: number };

export const GST_DEFAULTS: GstInputs = { mode: "add", amt: 10000, rate: 18, supply: "intra" };

// Slabs after the September 2025 rate changes, plus the special gold and diamond rates.
export const GST_SLABS = [
  { rate: 0, label: "0%", note: "Exempt: fresh food, milk, health and life insurance" },
  { rate: 0.25, label: "0.25%", note: "Rough diamonds and precious stones" },
  { rate: 3, label: "3%", note: "Gold, silver and jewellery" },
  { rate: 5, label: "5%", note: "Everyday goods, packaged food, medicines, many services" },
  { rate: 18, label: "18%", note: "Standard rate: most goods and services" },
  { rate: 40, label: "40%", note: "Luxury and sin goods: tobacco, aerated drinks, big cars" },
];

export function calcGst(s: GstInputs): GstResult {
  const amt = Math.max(0, s.amt);
  const r = Math.max(0, s.rate);
  const base = s.mode === "add" ? amt : (amt * 100) / (100 + r);
  const total = s.mode === "add" ? amt * (1 + r / 100) : amt;
  const tax = total - base;
  const split = s.supply === "intra";
  return { base, tax, total, cgst: split ? tax / 2 : 0, sgst: split ? tax / 2 : 0, igst: split ? 0 : tax };
}

/** ₹ with paise, Indian grouping. */
export const inr2 = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
