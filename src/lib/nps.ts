// NPS (National Pension System) projection and exit at retirement.
// Contributions are invested monthly at the expected return (compounded monthly).
// Exit rules (PFRDA amendment, December 2025):
//   non-government subscribers: up to 80% lump sum, at least 20% buys an annuity
//   government subscribers:     up to 60% lump sum, at least 40% annuity
//   corpus of ₹8 lakh or less:  can withdraw all of it
// Tax: 60% of the corpus is tax-free as a lump sum (section 10(12A)); anything taken
// above that is treated as taxable here. Annuity income is taxed at your slab.

export type Sector = "private" | "govt";

export type NpsInputs = {
  monthly: number;
  age: number;
  exitAge: number;
  current: number; // existing NPS corpus
  ret: number; // expected yearly return, %
  stepUp: number; // yearly increase in contribution, %
  sector: Sector;
  lumpPct: number; // % of corpus taken as lump sum
  annuityRate: number; // %
  inflation: number;
};

export type NpsYear = { age: number; invested: number; value: number };

export type NpsResult = {
  rows: NpsYear[];
  corpus: number;
  invested: number;
  gains: number;
  maxLump: number; // % allowed
  smallCorpus: boolean;
  lumpPct: number; // after applying the limit
  lump: number;
  lumpTaxFree: number;
  lumpTaxable: number;
  annuity: number;
  pension: number; // monthly
  pensionToday: number; // in today's money
  years: number;
};

export const SMALL_CORPUS = 800000;
export const MAX_LUMP: Record<Sector, number> = { private: 80, govt: 60 };
export const TAX_FREE_PCT = 60;

export const NPS_DEFAULTS: NpsInputs = {
  monthly: 10000,
  age: 30,
  exitAge: 60,
  current: 0,
  ret: 10,
  stepUp: 5,
  sector: "private",
  lumpPct: 60,
  annuityRate: 6,
  inflation: 6,
};

export function calcNps(s: NpsInputs): NpsResult {
  const years = Math.max(0, Math.round(s.exitAge - s.age));
  const i = s.ret / 1200;
  let bal = Math.max(0, s.current), invested = bal, sip = Math.max(0, s.monthly);
  const rows: NpsYear[] = [];
  for (let y = 1; y <= years; y++) {
    for (let k = 0; k < 12; k++) { bal = (bal + sip) * (1 + i); invested += sip; }
    rows.push({ age: s.age + y, invested, value: bal });
    sip *= 1 + s.stepUp / 100;
  }
  const corpus = bal;
  const smallCorpus = corpus <= SMALL_CORPUS;
  const maxLump = smallCorpus ? 100 : MAX_LUMP[s.sector];
  const lumpPct = Math.max(0, Math.min(maxLump, s.lumpPct));
  const lump = (corpus * lumpPct) / 100;
  const lumpTaxFree = Math.min(lump, (corpus * TAX_FREE_PCT) / 100);
  const annuity = corpus - lump;
  const pension = (annuity * s.annuityRate) / 1200;
  return {
    rows, corpus, invested, gains: corpus - invested, maxLump, smallCorpus, lumpPct,
    lump, lumpTaxFree, lumpTaxable: lump - lumpTaxFree, annuity, pension,
    pensionToday: pension / Math.pow(1 + s.inflation / 100, years), years,
  };
}
