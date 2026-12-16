// Gratuity under the Code on Social Security, 2020 (in force from 21 Nov 2025),
// which carries over the Payment of Gratuity Act formula:
//   covered employer:     last wages × 15/26 × years   (part-year over 6 months counts as a full year)
//   not covered:          last wages × 15/30 × completed years
// "Wages" = basic + DA. Under the Code, if allowances are more than half of total pay,
// the excess is added back, so wages are at least 50% of total pay.
// Eligibility: 5 years (4 years 240 days is commonly accepted), 1 year for fixed-term
// employees (paid pro rata), no minimum on death or disablement.

export type EmpType = "permanent" | "fixed";
export type Reason = "leave" | "death";

export type GratuityInputs = {
  basic: number; // monthly basic + DA
  gross: number; // monthly total pay, optional, for the 50% wage rule
  join: string;
  leave: string; // empty = today
  type: EmpType;
  reason: Reason;
  covered: boolean;
  govt: boolean;
  received: number; // optional: amount actually paid, for tax
};

export type Service = { y: number; m: number; d: number; years: number; days: number };

export type GratuityResult = {
  service: Service;
  wages: number;
  wageBumped: boolean;
  countedYears: number;
  eligible: boolean;
  why: string;
  formula: string;
  amount: number; // statutory amount, capped
  uncapped: number;
  capped: boolean;
  paid: number;
  exempt: number;
  taxable: number;
};

export const GRATUITY_CAP = 2000000;
export const TAX_FREE_LIMIT = 2000000;

export const GRATUITY_DEFAULTS: GratuityInputs = {
  basic: 60000,
  gross: 0,
  join: "2018-06-01",
  leave: "",
  type: "permanent",
  reason: "leave",
  covered: true,
  govt: false,
  received: 0,
};

export function serviceBetween(a: Date, b: Date): Service {
  let y = b.getFullYear() - a.getFullYear();
  let m = b.getMonth() - a.getMonth();
  let d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  if (y < 0) return { y: 0, m: 0, d: 0, years: 0, days: 0 };
  const days = Math.round((+b - +a) / 864e5);
  return { y, m, d, years: days / 365, days };
}

/** Days past the last full year, used for the "4 years 240 days" rule. */
const daysPastYears = (a: Date, s: Service) => {
  const anniv = new Date(a.getFullYear() + s.y, a.getMonth(), a.getDate());
  return s.days - Math.round((+anniv - +a) / 864e5);
};

export function calcGratuity(s: GratuityInputs, join: Date, leave: Date): GratuityResult {
  const service = serviceBetween(join, leave);
  const basic = Math.max(0, s.basic);
  const half = Math.max(0, s.gross) / 2;
  const wageBumped = s.covered && half > basic;
  const wages = wageBumped ? half : basic;

  let countedYears: number;
  let formula: string;
  let perYear: number;
  if (s.type === "fixed") {
    countedYears = service.years; // pro rata
    perYear = (wages * 15) / 26;
    formula = "wages × 15 ÷ 26 × service (pro rata)";
  } else if (s.covered) {
    countedYears = service.y + (service.m >= 6 && (service.m > 6 || service.d > 0) ? 1 : 0);
    perYear = (wages * 15) / 26;
    formula = "wages × 15 ÷ 26 × years";
  } else {
    countedYears = service.y;
    perYear = (wages * 15) / 30;
    formula = "wages × 15 ÷ 30 × completed years";
  }

  let eligible = true, why = "";
  if (s.reason === "death") why = "No minimum service on death or disablement.";
  else if (s.type === "fixed") {
    eligible = service.years >= 1;
    why = eligible ? "Fixed-term employees qualify after 1 year." : "Fixed-term employees need at least 1 year of service.";
  } else if (service.y >= 5) why = "You've completed at least 5 years of service.";
  else if (service.y === 4 && daysPastYears(join, service) >= 240) why = "4 years and 240 days is generally treated as 5 years.";
  else { eligible = false; why = "You need 5 years of continuous service (4 years and 240 days is generally accepted)."; }

  const uncapped = eligible ? perYear * countedYears : 0;
  const amount = Math.min(uncapped, GRATUITY_CAP);
  const paid = s.received > 0 ? s.received : amount;

  // tax: government employees fully exempt; others get the least of actual, ₹20 lakh, formula amount
  const exempt = s.govt ? paid : Math.min(paid, TAX_FREE_LIMIT, uncapped);
  return {
    service, wages, wageBumped, countedYears, eligible, why, formula, amount, uncapped,
    capped: uncapped > GRATUITY_CAP, paid, exempt, taxable: Math.max(0, paid - exempt),
  };
}
