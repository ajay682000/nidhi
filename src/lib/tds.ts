// TDS (tax deducted at source) on payments to residents, FY 2026-27.
// From 1 April 2026 the Income-tax Act, 2025 lists these together in one section (393);
// the rates and limits carry over from FY 2025-26. Section numbers here are the familiar
// ones from the 1961 Act, which most forms and people still use.
// Salary (TDS at slab rates) is left to the income tax calculator.

export type Basis = "year" | "txn" | "month" | "contract" | "property";
export type Payee = "ind" | "other";

export type TdsKind = {
  id: string;
  sec: string;
  label: string;
  group: "invest" | "rent" | "work" | "win";
  rate: { ind: number; other: number }; // %
  basis: Basis;
  limit: number;
  seniorLimit?: number;
  form15?: boolean; // Form 15G / 15H can stop the TDS
  payeeMatters?: boolean; // the rate differs for individuals/HUFs and others
  example: number;
  note: string;
};

export const GROUPS: { id: TdsKind["group"]; label: string }[] = [
  { id: "invest", label: "Interest & investments" },
  { id: "rent", label: "Rent & property" },
  { id: "work", label: "Work & business" },
  { id: "win", label: "Winnings" },
];

const same = (r: number) => ({ ind: r, other: r });

export const KINDS: TdsKind[] = [
  { id: "fd", sec: "194A", label: "Bank & post office interest", group: "invest", rate: same(10), basis: "year", limit: 50000, seniorLimit: 100000, form15: true, example: 75000,
    note: "Deducted when one bank's interest to you in the year crosses ₹50,000 (₹1,00,000 for senior citizens)." },
  { id: "int", sec: "194A", label: "Other interest", group: "invest", rate: same(10), basis: "year", limit: 10000, form15: true, example: 25000,
    note: "Interest from company deposits, bonds or loans, once it crosses ₹10,000 in the year." },
  { id: "div", sec: "194", label: "Dividends", group: "invest", rate: same(10), basis: "year", limit: 10000, form15: true, example: 20000,
    note: "Deducted by the company when its dividends to you cross ₹10,000 in the year." },
  { id: "mf", sec: "194K", label: "Mutual fund payouts (IDCW)", group: "invest", rate: same(10), basis: "year", limit: 10000, form15: true, example: 15000,
    note: "On income distributions from a fund house above ₹10,000 in the year. Redemptions have no TDS for residents." },
  { id: "vda", sec: "194S", label: "Crypto & other VDAs", group: "invest", rate: same(1), basis: "year", limit: 10000, example: 100000,
    note: "1% of what you're paid when you sell crypto, once sales cross ₹10,000 in the year (₹50,000 for some small payers)." },

  { id: "rent", sec: "194-I", label: "Rent: land, building or furniture", group: "rent", rate: same(10), basis: "month", limit: 50000, example: 60000,
    note: "Deducted by businesses and audited payers when rent is more than ₹50,000 a month." },
  { id: "rentpm", sec: "194-I", label: "Rent: plant & machinery", group: "rent", rate: same(2), basis: "month", limit: 50000, example: 80000,
    note: "Equipment hire, when the rent is more than ₹50,000 a month." },
  { id: "rentind", sec: "194-IB", label: "Rent paid by an individual", group: "rent", rate: same(2), basis: "month", limit: 50000, example: 60000,
    note: "Salaried people and others not under audit deduct 2% when rent is more than ₹50,000 a month, once a year or when the tenancy ends." },
  { id: "prop", sec: "194-IA", label: "Buying property", group: "rent", rate: same(1), basis: "property", limit: 5000000, example: 7500000,
    note: "The buyer deducts 1% when the price is ₹50 lakh or more, on the price or the stamp duty value, whichever is higher." },

  { id: "prof", sec: "194J", label: "Professional fees", group: "work", rate: same(10), basis: "year", limit: 50000, example: 120000,
    note: "Fees to doctors, lawyers, CAs, consultants and other professionals above ₹50,000 in the year." },
  { id: "tech", sec: "194J", label: "Technical services", group: "work", rate: same(2), basis: "year", limit: 50000, example: 120000,
    note: "Technical services, call centres and film royalties, above ₹50,000 in the year." },
  { id: "contract", sec: "194C", label: "Contractor payments", group: "work", rate: { ind: 1, other: 2 }, basis: "contract", limit: 30000, payeeMatters: true, example: 40000,
    note: "1% for individuals and HUFs, 2% for firms and companies, when one bill is over ₹30,000 or the year's total over ₹1,00,000." },
  { id: "comm", sec: "194H", label: "Commission or brokerage", group: "work", rate: same(2), basis: "year", limit: 20000, example: 50000,
    note: "Commission and brokerage above ₹20,000 in the year." },
  { id: "ins", sec: "194D", label: "Insurance commission", group: "work", rate: { ind: 2, other: 10 }, basis: "year", limit: 20000, payeeMatters: true, example: 50000,
    note: "Paid to insurance agents: 2% for individuals, 10% for companies, above ₹20,000 in the year." },
  { id: "partner", sec: "194T", label: "Partner's salary or interest", group: "work", rate: same(10), basis: "year", limit: 20000, example: 600000,
    note: "A firm deducts 10% from a partner's salary, bonus, commission or interest above ₹20,000 in the year." },

  { id: "win", sec: "194B", label: "Lottery, game show or quiz", group: "win", rate: same(30), basis: "txn", limit: 10000, example: 50000,
    note: "30% of any single win over ₹10,000. Prizes in kind are taxed on their value, so the payer may ask you to pay the TDS." },
];

export const CONTRACT_YEAR_LIMIT = 100000;
export const NO_PAN_RATE = 20;

export type TdsInputs = {
  kind: string;
  amount: number; // the payment, the year's total, or the monthly rent (by kind)
  total: number; // contract: the year's total so far, this bill included; property: stamp duty value
  months: number; // rent: months in the year
  payee: Payee;
  senior: boolean;
  pan: boolean;
  form15: boolean;
};

export const TDS_DEFAULTS: TdsInputs = {
  kind: "fd",
  amount: 75000,
  total: 0,
  months: 12,
  payee: "ind",
  senior: false,
  pan: true,
  form15: false,
};

export type TdsResult = {
  kind: TdsKind;
  limit: number;
  applies: boolean;
  rate: number; // % actually applied, 0 when no TDS
  baseRate: number; // the kind's own rate for this payee
  base: number; // the amount TDS is worked out on
  gross: number; // what the payee is owed in all
  tds: number;
  net: number; // gross − TDS
  perMonth: number; // rent: TDS each month
  reason: string;
  valid: boolean;
};

export const kindOf = (id: string) => KINDS.find((k) => k.id === id) ?? KINDS[0];

export function calcTds(s: TdsInputs): TdsResult {
  const kind = kindOf(s.kind);
  const amt = Math.max(0, s.amount || 0);
  const months = Math.max(1, Math.min(12, Math.round(s.months || 1)));
  const baseRate = kind.rate[s.payee] ?? kind.rate.ind;
  const limit = kind.id === "fd" && s.senior ? kind.seniorLimit ?? kind.limit : kind.limit;
  const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

  let applies = false, base = amt, gross = amt, reason = "";
  switch (kind.basis) {
    case "year":
      applies = amt > limit;
      reason = applies ? `The year's total is over the ${inr(limit)} limit, so TDS applies to all of it.` : `Up to ${inr(limit)} in the year has no TDS.`;
      break;
    case "txn":
      applies = amt > limit;
      reason = applies ? `This payment is over ${inr(limit)}.` : `Payments up to ${inr(limit)} have no TDS.`;
      break;
    case "month":
      applies = amt > limit;
      base = gross = amt * months;
      reason = applies ? `Rent is over ${inr(limit)} a month.` : `Rent up to ${inr(limit)} a month has no TDS.`;
      break;
    case "contract": {
      const yearTotal = Math.max(amt, s.total || 0);
      applies = amt > limit || yearTotal > CONTRACT_YEAR_LIMIT;
      reason = amt > limit
        ? `This bill is over ${inr(limit)}.`
        : yearTotal > CONTRACT_YEAR_LIMIT
          ? `The year's total is over ${inr(CONTRACT_YEAR_LIMIT)}, so every bill has TDS.`
          : `No TDS while each bill is up to ${inr(limit)} and the year's total up to ${inr(CONTRACT_YEAR_LIMIT)}.`;
      break;
    }
    case "property":
      applies = amt >= limit;
      base = Math.max(amt, s.total || 0);
      reason = applies
        ? base > amt ? "The stamp duty value is higher than the price, so TDS is on that." : "The price is ₹50 lakh or more."
        : "Property under ₹50 lakh has no TDS.";
      break;
  }

  if (applies && kind.form15 && s.form15) {
    applies = false;
    reason = `With Form ${s.senior ? "15H" : "15G"} given, the payer won't deduct TDS.`;
  }

  let rate = applies ? baseRate : 0;
  if (applies && !s.pan && rate < NO_PAN_RATE) {
    rate = NO_PAN_RATE;
    reason += ` Without a PAN, TDS is ${NO_PAN_RATE}%.`;
  }
  const tds = (base * rate) / 100;
  return {
    kind, limit, applies, rate, baseRate, base, gross, tds,
    net: gross - tds,
    perMonth: kind.basis === "month" ? tds / months : 0,
    reason: reason.trim(),
    valid: amt > 0,
  };
}
