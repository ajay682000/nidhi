// HRA (house rent allowance) exemption, old tax regime.
// Exempt HRA is the least of:
//   1. HRA actually received
//   2. Rent paid − 10% of salary
//   3. 50% of salary in the listed cities, 40% elsewhere
// "Salary" here is basic + DA that counts for retirement benefits (+ turnover commission).
// From FY 2026-27 (Income-tax Rules 2026) eight cities qualify for 50%.

export type Period = "m" | "y";

export type HraInputs = {
  period: Period;
  months: number; // months you paid rent (monthly mode)
  basic: number;
  da: number;
  hra: number;
  rent: number;
  city: string;
  slab: number; // tax rate to estimate savings (old regime), before cess
};

export type HraRule = { key: "hra" | "rent" | "cap"; label: string; value: number };

export type HraResult = {
  salary: number; // yearly basic + DA over the rent period
  hraY: number;
  rentY: number;
  metro: boolean;
  rules: HraRule[];
  exempt: number;
  taxable: number;
  limiting: HraRule["key"];
  bestRent: number; // yearly rent at which the exemption stops growing
  maxExempt: number;
  taxSaved: number;
};

export const METRO_CITIES = ["Delhi", "Mumbai", "Kolkata", "Chennai", "Bengaluru", "Hyderabad", "Pune", "Ahmedabad"];
export const OTHER_CITY = "Other city";

export const HRA_DEFAULTS: HraInputs = {
  period: "m",
  months: 12,
  basic: 50000,
  da: 0,
  hra: 20000,
  rent: 25000,
  city: "Bengaluru",
  slab: 30,
};

export function calcHra(s: HraInputs): HraResult {
  const k = s.period === "m" ? Math.max(1, Math.min(12, Math.round(s.months))) : 1;
  const salary = (Math.max(0, s.basic) + Math.max(0, s.da)) * k;
  const hraY = Math.max(0, s.hra) * k;
  const rentY = Math.max(0, s.rent) * k;
  const metro = METRO_CITIES.includes(s.city);
  const capPct = metro ? 50 : 40;

  const rules: HraRule[] = [
    { key: "hra", label: "HRA you received", value: hraY },
    { key: "rent", label: "Rent paid − 10% of salary", value: Math.max(0, rentY - 0.1 * salary) },
    { key: "cap", label: `${capPct}% of salary (${metro ? "listed city" : "other city"})`, value: (salary * capPct) / 100 },
  ];
  const min = rules.reduce((a, r) => (r.value < a.value ? r : a));
  const exempt = min.value;
  const maxExempt = Math.min(hraY, (salary * capPct) / 100);
  return {
    salary, hraY, rentY, metro, rules, exempt, taxable: Math.max(0, hraY - exempt), limiting: min.key,
    bestRent: maxExempt + 0.1 * salary, maxExempt,
    taxSaved: (exempt * s.slab / 100) * 1.04,
  };
}
