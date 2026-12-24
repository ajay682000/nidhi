// Monthly budget and savings helpers.
// Spending is split into needs and wants; whatever income is left is the month's saving.
// Savings grow monthly at the rate that compounds to the yearly return, and each
// month's saving is added at the end of the month:
//   balance = balance × (1 + r)^(1/12) + saving

export const NEEDS = [
  { k: "rent", label: "Rent or home loan" },
  { k: "food", label: "Groceries" },
  { k: "bills", label: "Bills & phone" },
  { k: "commute", label: "Commute & fuel" },
  { k: "care", label: "School, health & insurance" },
  { k: "emi", label: "Other EMIs" },
] as const;

export const WANTS = [
  { k: "eating", label: "Eating out" },
  { k: "shop", label: "Shopping" },
  { k: "fun", label: "Entertainment" },
  { k: "travel", label: "Travel & other" },
] as const;

export type ItemKey = (typeof NEEDS)[number]["k"] | (typeof WANTS)[number]["k"];

/** Target shares of income, in %: needs, wants, savings. */
export const RULES = [
  { id: "50/30/20", needs: 50, wants: 30, save: 20, hint: "Balanced" },
  { id: "60/20/20", needs: 60, wants: 20, save: 20, hint: "High rent" },
  { id: "40/20/40", needs: 40, wants: 20, save: 40, hint: "Save hard" },
] as const;
export type RuleId = (typeof RULES)[number]["id"];

export type BudgetInputs = Record<ItemKey, number> & {
  income: number; // take-home a month, from every source
  rule: RuleId;
  saved: number; // what is already saved
  ret: number; // % a year
  years: number;
  goal: number;
};

export const BUDGET_DEFAULTS: BudgetInputs = {
  income: 80000,
  rent: 18000, food: 9000, bills: 4000, commute: 4000, care: 4000, emi: 0,
  eating: 6000, shop: 5000, fun: 3000, travel: 4000,
  rule: "50/30/20",
  saved: 150000, ret: 7, years: 5, goal: 1000000,
};

export const EMERGENCY_MONTHS = 6;
const MAX_MONTHS = 1200; // beyond 100 years, call it never

export type BucketId = "needs" | "wants" | "save";
export type Bucket = {
  id: BucketId;
  label: string;
  amount: number; // savings can be negative
  share: number; // of income, 0–1; savings can be negative
  target: number; // ₹ a month
  targetShare: number;
  ok: boolean; // within the limit, or at least the savings target
};

export type BudgetRow = { year: number; put: number; growth: number; value: number };

export type BudgetResult = {
  buckets: Bucket[]; // needs, wants, save
  needs: number;
  wants: number;
  spend: number;
  save: number; // income − spending; negative when overspending
  rows: BudgetRow[];
  value: number; // savings after the chosen years
  put: number; // starting savings + everything added
  emergency: number; // the emergency fund to aim for
  covered: number | null; // months of needs the savings cover now; null with no needs
  emergencyIn: number | null; // months until it is full; 0 = already, null = never
  goalIn: number | null;
  lasts: number | null; // when overspending: whole months until savings run out; null = they don't
  valid: boolean;
};

const pos = (v: number) => Math.max(0, v || 0);

/** Months until savings reach a target; 0 if already there, null if they never do. */
function monthsTo(target: number, start: number, add: number, i: number) {
  let bal = start;
  for (let m = 0; m <= MAX_MONTHS; m++) {
    if (bal >= target - 0.005) return m;
    const next = bal * (1 + i) + add;
    if (next <= bal) return null;
    bal = next;
  }
  return null;
}

/** Whole months that savings can cover a monthly shortfall. */
function monthsLeft(start: number, gap: number, i: number) {
  let bal = start;
  for (let m = 0; m < MAX_MONTHS; m++) {
    bal = bal * (1 + i) - gap;
    if (bal < 0) return m;
  }
  return null;
}

export function calcBudget(s: BudgetInputs): BudgetResult {
  const income = pos(s.income);
  const needs = NEEDS.reduce((a, x) => a + pos(s[x.k]), 0);
  const wants = WANTS.reduce((a, x) => a + pos(s[x.k]), 0);
  const spend = needs + wants;
  const save = income - spend;
  const rule = RULES.find((r) => r.id === s.rule) ?? RULES[0];
  const bucket = (id: BucketId, label: string, amount: number): Bucket => {
    const targetShare = rule[id] / 100;
    const target = income * targetShare;
    return {
      id, label, amount, target, targetShare,
      share: income > 0 ? amount / income : 0,
      ok: id === "save" ? amount >= target - 0.5 : amount <= target + 0.5,
    };
  };

  const start = pos(s.saved);
  const i = Math.pow(1 + pos(s.ret) / 100, 1 / 12) - 1;
  const add = Math.max(0, save);
  const n = Math.max(1, Math.min(40, Math.round(s.years || 1)));
  const rows: BudgetRow[] = [];
  let bal = start;
  for (let y = 1; y <= n; y++) {
    for (let m = 0; m < 12; m++) bal = bal * (1 + i) + add;
    const put = start + add * 12 * y;
    rows.push({ year: y, put, growth: Math.max(0, bal - put), value: bal });
  }
  const last = rows[rows.length - 1];
  const emergency = needs * EMERGENCY_MONTHS;

  return {
    buckets: [bucket("needs", "Needs", needs), bucket("wants", "Wants", wants), bucket("save", "Savings", save)],
    needs, wants, spend, save, rows,
    value: last.value,
    put: last.put,
    emergency,
    covered: needs > 0 ? start / needs : null,
    emergencyIn: save < 0 ? null : monthsTo(emergency, start, add, i),
    goalIn: save < 0 ? null : monthsTo(pos(s.goal), start, add, i),
    lasts: save < 0 ? monthsLeft(start, -save, i) : null,
    valid: income > 0,
  };
}
