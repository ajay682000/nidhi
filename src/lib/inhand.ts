// In-hand (take-home) salary from CTC, FY 2026-27.
// CTC − employer PF − gratuity − variable pay = gross salary.
// Gross − employee PF − professional tax − income tax = in-hand.
// Tax comes from the income tax engine in ./tax, so both calculators always agree.

import { calcTax, LIMITS, type Regime, type TaxInputs } from "./tax";

export type PfMode = "full" | "cap" | "none";
export type BasicMode = "pct" | "m" | "y"; // % of CTC, ₹ a month, ₹ a year
export type PtPeriod = "m" | "y";

export type InHandInputs = {
  ctc: number; // yearly cost to company, including variable pay
  basicMode: BasicMode; // how the basic salary is entered
  basicPct: number; // basic salary as a % of CTC
  basicAmt: number; // basic salary in ₹, a month or a year as basicMode says
  variable: number; // yearly variable pay / bonus inside the CTC
  pf: PfMode; // full: 12% of basic; cap: 12% of ₹15,000; none
  gratuity: boolean; // gratuity (4.81% of basic) counted in the CTC
  pt: number; // professional tax, a month or a year as ptPeriod says
  ptPeriod: PtPeriod;
  regime: Regime;
  // old regime only
  hra: number; // exempt HRA, yearly
  c80: number; // 80C on top of your own PF: PPF, ELSS, insurance, etc.
  d80: number; // 80D health insurance
};

export const INHAND_DEFAULTS: InHandInputs = {
  ctc: 1200000,
  basicMode: "pct",
  basicPct: 40,
  basicAmt: 40000,
  variable: 0,
  pf: "full",
  gratuity: true,
  pt: 200,
  ptPeriod: "m",
  regime: "new",
  hra: 0,
  c80: 0,
  d80: 0,
};

export const PF_WAGE_CAP = 15000; // monthly PF wage ceiling
export const PF_RATE = 0.12;
export const GRATUITY_RATE = 0.0481; // 15/26 of a month's basic per year ≈ 4.81%
export const PT_MAX_YEAR = 2500; // constitutional limit on professional tax

export type RegimeTake = {
  regime: Regime;
  tax: number; // yearly tax on the whole salary, bonus included
  taxFixed: number; // yearly tax on the fixed part only
  monthlyTax: number; // what comes out of each month's pay
  monthly: number; // in-hand a month, without variable pay
  bonusNet: number; // variable pay after the extra tax it adds
  yearly: number; // everything you take home in a year
};

export type InHandResult = {
  ctc: number;
  basic: number;
  employerPf: number;
  gratuity: number;
  variable: number;
  gross: number; // fixed gross salary, yearly
  employeePf: number;
  pt: number;
  regime: Regime;
  take: RegimeTake; // the chosen regime
  other: RegimeTake; // the other regime, to compare
  better: Regime;
  valid: boolean;
  share: number; // yearly take-home ÷ CTC
  /** Where each rupee of CTC goes, yearly, largest story first. */
  parts: { key: "inhand" | "bonus" | "tax" | "pf" | "gratuity" | "pt"; label: string; amount: number }[];
};

const nonNeg = (v: number) => Math.max(0, v || 0);

function regimeTake(s: InHandInputs, regime: Regime, gross: number, variable: number, employeePf: number, pt: number): RegimeTake {
  const base: TaxInputs = {
    salary: 0, other: 0, age: "lt60",
    hra: nonNeg(s.hra),
    c80: Math.min(LIMITS.c80, employeePf + nonNeg(s.c80)),
    d80: nonNeg(s.d80),
    nps1b: 0, homeInt: 0,
    otherDed: pt, // professional tax is deductible in the old regime only; calcTax ignores it in the new one
    empNps: 0,
  };
  const tax = calcTax({ ...base, salary: gross + variable }, regime).total;
  const taxFixed = calcTax({ ...base, salary: gross }, regime).total;
  const monthly = (gross - employeePf - pt - taxFixed) / 12;
  const bonusNet = variable - (tax - taxFixed);
  return { regime, tax, taxFixed, monthlyTax: taxFixed / 12, monthly, bonusNet, yearly: monthly * 12 + bonusNet };
}

export function calcInHand(s: InHandInputs): InHandResult {
  const ctc = nonNeg(s.ctc);
  const variable = Math.min(nonNeg(s.variable), ctc);
  const basic = Math.min(ctc - variable,
    s.basicMode === "pct" ? (ctc * Math.min(100, nonNeg(s.basicPct))) / 100
      : s.basicMode === "m" ? nonNeg(s.basicAmt) * 12 : nonNeg(s.basicAmt));
  const employerPf =
    s.pf === "full" ? basic * PF_RATE : s.pf === "cap" ? Math.min(basic / 12, PF_WAGE_CAP) * PF_RATE * 12 : 0;
  const gratuity = s.gratuity ? basic * GRATUITY_RATE : 0;
  const gross = Math.max(0, ctc - variable - employerPf - gratuity);
  const employeePf = Math.min(employerPf, gross);
  const pt = Math.min(PT_MAX_YEAR, nonNeg(s.pt) * (s.ptPeriod === "y" ? 1 : 12), Math.max(0, gross - employeePf));

  const take = regimeTake(s, s.regime, gross, variable, employeePf, pt);
  const other = regimeTake(s, s.regime === "new" ? "old" : "new", gross, variable, employeePf, pt);
  const better = take.yearly >= other.yearly ? s.regime : other.regime;

  const parts: InHandResult["parts"] = [
    { key: "inhand", label: "In your account", amount: Math.max(0, take.monthly * 12) },
    { key: "bonus", label: "Variable pay after tax", amount: Math.max(0, take.bonusNet) },
    { key: "tax", label: "Income tax", amount: take.tax },
    { key: "pf", label: "PF (yours + employer's)", amount: employeePf + employerPf },
    { key: "gratuity", label: "Gratuity", amount: gratuity },
    { key: "pt", label: "Professional tax", amount: pt },
  ];

  return {
    ctc, basic, employerPf, gratuity, variable, gross, employeePf, pt, regime: s.regime,
    take, other, better, valid: ctc > 0,
    share: ctc ? take.yearly / ctc : 0,
    parts,
  };
}
