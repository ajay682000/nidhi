// Sukanya Samriddhi Yojana (SSY).
// - Open for a girl under 10. Deposits for 15 years from opening; matures 21 years from opening.
// - ₹250 to ₹1.5 lakh a financial year.
// - Interest is worked out monthly on the balance on the 5th, and credited once a year.
//   So a yearly deposit made by 5 April earns interest for the whole year.
// - From 18, up to 50% of the balance at the end of the previous year can be taken for education.

export type SsyFreq = "yearly" | "monthly";

export type SsyInputs = {
  amount: number; // per deposit (a year or a month)
  freq: SsyFreq;
  age: number; // girl's age at opening, 0–10
  startYear: number; // calendar year the first FY starts in
  rate: number; // % a year
};

export type SsyYear = { year: number; fy: string; age: number; deposit: number; interest: number; balance: number };

export type SsyResult = {
  rows: SsyYear[];
  deposited: number;
  interest: number;
  maturity: number;
  yearly: number; // deposit a year, after the cap
  capped: boolean;
  belowMin: boolean;
  depositYears: number;
  withdraw18: { age: number; fy: string; amount: number } | null;
};

export const SSY_MIN = 250;
export const SSY_MAX = 150000;
export const DEPOSIT_YEARS = 15;
export const TERM_YEARS = 21;
export const SSY_RATE = 8.2;

export const SSY_DEFAULTS: SsyInputs = { amount: 150000, freq: "yearly", age: 2, startYear: 2026, rate: SSY_RATE };

const fyLabel = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, "0")}`;

export function calcSsy(s: SsyInputs): SsyResult {
  const raw = s.freq === "monthly" ? s.amount * 12 : s.amount;
  const yearly = Math.min(SSY_MAX, Math.max(0, raw));
  const monthly = s.freq === "monthly" ? yearly / 12 : 0;
  const r = s.rate / 1200;
  let bal = 0, deposited = 0, interest = 0;
  const rows: SsyYear[] = [];
  for (let y = 1; y <= TERM_YEARS; y++) {
    const paying = y <= DEPOSIT_YEARS;
    let dep = 0, yi = 0;
    for (let m = 0; m < 12; m++) {
      if (paying) {
        const d = s.freq === "yearly" ? (m === 0 ? yearly : 0) : monthly;
        bal += d; dep += d;
      }
      yi += bal * r; // monthly interest on the balance after the deposit (made by the 5th)
    }
    yi = Math.round(yi); // interest is credited in whole rupees
    bal += yi; deposited += dep; interest += yi;
    rows.push({ year: y, fy: fyLabel(s.startYear + y - 1), age: s.age + y, deposit: dep, interest: yi, balance: bal });
  }
  // she turns 18 during year (18 − age); 50% of the balance at the end of the year before that
  const k = 18 - s.age - 1;
  const withdraw18 = k >= 1 && k <= TERM_YEARS
    ? { age: 18, fy: fyLabel(s.startYear + k), amount: rows[k - 1].balance / 2 }
    : null;
  return {
    rows, deposited, interest, maturity: bal, yearly, capped: raw > SSY_MAX, belowMin: raw > 0 && raw < SSY_MIN,
    depositYears: DEPOSIT_YEARS, withdraw18,
  };
}
