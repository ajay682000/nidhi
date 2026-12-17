// Rent vs buy: what you'd be worth after some years if you bought a home with a loan,
// against renting the same home and investing what buying would have cost.
//
// Both sides spend the same each month. The buyer pays the down payment and buying costs
// up front, then the EMI and upkeep. The renter puts those up-front costs into investments,
// pays rent, and invests whatever the buyer would have paid on top of the rent. When rent
// costs more than owning (late in the loan, or after it ends), the buyer invests the difference.
// At the end: the buyer has the home (less selling costs and what's left on the loan) plus any
// investments; the renter has their investments.

export type RentBuyInputs = {
  price: number; // home price
  down: number; // down payment, % of price
  loanRate: number; // % a year
  tenure: number; // loan years
  buyCost: number; // stamp duty, registration and other buying costs, % of price
  upkeep: number; // maintenance, property tax and insurance, % of home value a year
  growth: number; // home price growth, % a year
  sellCost: number; // brokerage and costs when you sell, % of value
  rent: number; // monthly rent for a similar home today
  rentHike: number; // % a year
  ret: number; // return on investments, % a year
  years: number; // how long you'd stay
};

export const RENTBUY_DEFAULTS: RentBuyInputs = {
  price: 8000000,
  down: 20,
  loanRate: 8.5,
  tenure: 20,
  buyCost: 7,
  upkeep: 0.5,
  growth: 5,
  sellCost: 1,
  rent: 25000,
  rentHike: 5,
  ret: 10,
  years: 15,
};

export type RentBuyRow = {
  year: number;
  value: number; // home value at year end
  balance: number; // loan left
  equity: number; // value less selling costs less loan left
  buyNet: number; // equity + the buyer's investments
  rentNet: number; // the renter's investments
  rentYear: number; // rent paid this year
  ownYear: number; // EMI + upkeep paid this year
};

export type RentBuyResult = {
  rows: RentBuyRow[];
  loan: number;
  emi: number;
  upfront: number; // down payment + buying costs
  rentPaid: number;
  interestPaid: number;
  upkeepPaid: number;
  buyNet: number;
  rentNet: number;
  gap: number; // buyNet − rentNet
  winner: "buy" | "rent" | "tie";
  breakEven: number | null; // first year from which buying stays ahead
  rentToPrice: number; // yearly rent ÷ price, %
  firstGap: number; // month one: owning cost − rent (positive: buying costs more each month)
  valid: boolean;
};

export function emiOf(loan: number, ratePct: number, months: number) {
  if (loan <= 0 || months <= 0) return 0;
  const r = ratePct / 1200;
  return r === 0 ? loan / months : (loan * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

export function calcRentBuy(s: RentBuyInputs): RentBuyResult {
  const price = Math.max(0, s.price || 0);
  const down = Math.min(100, Math.max(0, s.down || 0)) / 100;
  const years = Math.max(1, Math.min(40, Math.round(s.years || 1)));
  const n = Math.max(1, Math.min(30, Math.round(s.tenure || 1))) * 12;
  const loan = price * (1 - down);
  const emi = emiOf(loan, Math.max(0, s.loanRate || 0), n);
  const r = Math.max(0, s.loanRate || 0) / 1200;
  const g = Math.max(-20, s.growth || 0) / 100;
  const mr = Math.pow(1 + Math.max(-50, s.ret || 0) / 100, 1 / 12) - 1; // monthly return
  const upfront = price * down + price * Math.max(0, s.buyCost || 0) / 100;
  const sell = Math.max(0, s.sellCost || 0) / 100;

  let balance = loan, buyPot = 0, rentPot = upfront;
  let rentPaid = 0, interestPaid = 0, upkeepPaid = 0;
  let firstGap = 0;
  const rows: RentBuyRow[] = [];

  for (let y = 1; y <= years; y++) {
    const valueStart = price * Math.pow(1 + g, y - 1);
    const upkeepM = (valueStart * Math.max(0, s.upkeep || 0)) / 100 / 12;
    const rentM = Math.max(0, s.rent || 0) * Math.pow(1 + (s.rentHike || 0) / 100, y - 1);
    let rentYear = 0, ownYear = 0;
    for (let m = 1; m <= 12; m++) {
      const k = (y - 1) * 12 + m;
      let pay = 0;
      if (k <= n && balance > 0) {
        const int = balance * r;
        pay = Math.min(emi, balance + int);
        balance = Math.max(0, balance + int - pay);
        interestPaid += int;
      }
      const own = pay + upkeepM;
      if (k === 1) firstGap = own - rentM;
      const diff = own - rentM;
      rentPot = rentPot * (1 + mr) + Math.max(0, diff);
      buyPot = buyPot * (1 + mr) + Math.max(0, -diff);
      rentYear += rentM;
      ownYear += own;
      upkeepPaid += upkeepM;
    }
    rentPaid += rentYear;
    const value = price * Math.pow(1 + g, y);
    const equity = value * (1 - sell) - balance;
    rows.push({ year: y, value, balance, equity, buyNet: equity + buyPot, rentNet: rentPot, rentYear, ownYear });
  }

  const last = rows[rows.length - 1];
  const gap = last.buyNet - last.rentNet;
  // the year from which buying stays ahead to the end
  let breakEven: number | null = null;
  for (let i = rows.length - 1; i >= 0 && rows[i].buyNet >= rows[i].rentNet; i--) breakEven = rows[i].year;

  return {
    rows, loan, emi, upfront, rentPaid, interestPaid, upkeepPaid,
    buyNet: last.buyNet, rentNet: last.rentNet, gap,
    winner: Math.abs(gap) < Math.max(1000, last.rentNet * 0.005) ? "tie" : gap > 0 ? "buy" : "rent",
    breakEven,
    rentToPrice: price > 0 ? ((s.rent || 0) * 12 * 100) / price : 0,
    firstGap,
    valid: price > 0 && (s.rent || 0) > 0,
  };
}
