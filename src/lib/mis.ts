// Post Office Monthly Income Scheme (POMIS).
// - One-time deposit for 5 years. Interest is paid out every month (it doesn't compound).
// - ₹1,000 minimum; ₹9 lakh in a single account, ₹15 lakh in a joint account.
// - Early closure: not in the first year; 2% of the deposit is deducted before 3 years, 1% after.
// - Interest is taxable at your slab. A common plan is to put each payout into a Post Office RD.
import { rdValue } from "./rd";

export type MisHolder = "single" | "joint";

export type MisInputs = {
  amount: number;
  holder: MisHolder;
  rate: number; // % a year
  slab: number; // income tax slab, %
  reinvest: boolean;
  rdRate: number; // % a year, Post Office RD
  start: string; // "YYYY-MM" or "" for this month
  closeAfter: number; // months, for the early-closure estimate
};

export type MisResult = {
  deposit: number; // after the limit
  limit: number;
  capped: boolean;
  belowMin: boolean;
  monthly: number;
  yearly: number;
  total: number; // interest over 5 years
  monthlyAfterTax: number;
  taxTotal: number;
  rdMaturity: number;
  rdInterest: number;
  endWealth: number; // deposit back + payouts (or RD maturity)
  early: { months: number; penaltyPct: number; penalty: number; interest: number; back: number; net: number };
};

export const MIS_MONTHS = 60;
export const MIS_MIN = 1000;
export const MIS_LIMIT: Record<MisHolder, number> = { single: 900000, joint: 1500000 };
export const MIS_RATE = 7.4;
export const PO_RD_RATE = 6.7;
export const SLABS = [0, 5, 10, 15, 20, 25, 30];

export const MIS_DEFAULTS: MisInputs = {
  amount: 900000, holder: "single", rate: MIS_RATE, slab: 20, reinvest: false, rdRate: PO_RD_RATE, start: "", closeAfter: 30,
};

export function calcMis(s: MisInputs): MisResult {
  const limit = MIS_LIMIT[s.holder];
  const deposit = Math.min(limit, Math.max(0, s.amount));
  const monthly = (deposit * s.rate) / 1200;
  const total = monthly * MIS_MONTHS;
  const taxRate = (s.slab / 100) * 1.04; // with 4% cess
  const rdMaturity = rdValue(monthly, s.rdRate / 100, MIS_MONTHS, MIS_MONTHS);

  const m = Math.max(12, Math.min(MIS_MONTHS - 1, Math.round(s.closeAfter)));
  const penaltyPct = m < 36 ? 2 : 1;
  const penalty = (deposit * penaltyPct) / 100;
  const interest = monthly * m;

  return {
    deposit, limit, capped: s.amount > limit, belowMin: s.amount > 0 && s.amount < MIS_MIN,
    monthly, yearly: monthly * 12, total,
    monthlyAfterTax: monthly * (1 - taxRate), taxTotal: total * taxRate,
    rdMaturity, rdInterest: rdMaturity - total,
    endWealth: deposit + (s.reinvest ? rdMaturity : total),
    early: { months: m, penaltyPct, penalty, interest, back: deposit - penalty, net: interest - penalty },
  };
}
