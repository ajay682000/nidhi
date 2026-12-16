// EPF (Employees' Provident Fund) projection.
// - You put in 12% of wages (basic + DA), plus any VPF.
// - Your employer puts in 12%: 8.33% of wages up to the ceiling goes to EPS (pension),
//   the rest goes to your EPF account.
// - Interest is worked out on each month's closing balance at rate ÷ 12 and credited
//   once a year, as EPFO does.
// - EPS pension = pensionable salary × years of service ÷ 70 (salary capped at the ceiling).

export type PfBase = "full" | "capped";

export type PfInputs = {
  basic: number; // monthly basic + DA
  age: number;
  retire: number;
  balance: number; // current EPF balance
  hike: number; // yearly pay rise, %
  rate: number; // EPF interest, % a year
  vpf: number; // voluntary PF, % of wages
  base: PfBase; // PF on full wages or capped at the ceiling
  ceiling: number;
  pastService: number; // years already in EPS
};

export type PfYear = {
  year: number;
  age: number;
  basic: number;
  you: number;
  employer: number;
  eps: number;
  interest: number;
  balance: number;
};

export type PfResult = {
  rows: PfYear[];
  corpus: number;
  you: number;
  employer: number;
  interest: number;
  eps: number;
  first: { you: number; vpf: number; employer: number; eps: number };
  pension: number;
  service: number;
  overTaxLimit: boolean;
};

export const PF_DEFAULTS: PfInputs = {
  basic: 40000,
  age: 28,
  retire: 58,
  balance: 200000,
  hike: 6,
  rate: 8.25,
  vpf: 0,
  base: "full",
  ceiling: 25000,
  pastService: 4,
};

export const CEILINGS = [
  { v: 25000, label: "₹25,000", note: "from 17 Sep 2026" },
  { v: 15000, label: "₹15,000", note: "Sep 2014 – Sep 2026" },
];

export const TAX_FREE_CONTRIB = 250000; // employee contributions a year above which interest is taxable

export function monthlySplit(basic: number, s: Pick<PfInputs, "vpf" | "base" | "ceiling">) {
  const pfWages = s.base === "capped" ? Math.min(basic, s.ceiling) : basic;
  const you = pfWages * 0.12;
  const vpf = basic * (s.vpf / 100);
  const eps = Math.min(basic, s.ceiling) * 0.0833;
  const employer = Math.max(0, pfWages * 0.12 - eps);
  return { you, vpf, employer, eps };
}

export function calcPf(s: PfInputs): PfResult {
  const years = Math.max(0, Math.round(s.retire - s.age));
  const r = s.rate / 1200;
  let bal = Math.max(0, s.balance);
  let basic = Math.max(0, s.basic);
  let you = 0, employer = 0, interest = 0, eps = 0, overTaxLimit = false;
  const rows: PfYear[] = [];
  for (let y = 1; y <= years; y++) {
    const m = monthlySplit(basic, s);
    let yi = 0;
    for (let k = 0; k < 12; k++) {
      bal += m.you + m.vpf + m.employer;
      yi += bal * r;
    }
    bal += yi;
    const yYou = (m.you + m.vpf) * 12, yEmp = m.employer * 12, yEps = m.eps * 12;
    if (yYou > TAX_FREE_CONTRIB) overTaxLimit = true;
    you += yYou; employer += yEmp; eps += yEps; interest += yi;
    rows.push({ year: y, age: s.age + y, basic, you: yYou, employer: yEmp, eps: yEps, interest: yi, balance: bal });
    basic *= 1 + s.hike / 100;
  }
  const service = Math.max(0, s.pastService) + years;
  // pensionable salary: average of the last 5 years' wages, capped at the ceiling
  const last = rows.slice(-5);
  const pensionable = last.length ? Math.min(s.ceiling, last.reduce((a, x) => a + x.basic, 0) / last.length) : Math.min(s.ceiling, s.basic);
  const pension = service >= 10 ? (pensionable * Math.min(service, 35)) / 70 : 0;
  return {
    rows, corpus: bal, you, employer, interest, eps, first: monthlySplit(s.basic, s),
    pension, service, overTaxLimit,
  };
}
