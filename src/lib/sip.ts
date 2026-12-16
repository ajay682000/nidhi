// SIP (systematic investment plan) helpers.
// Each instalment is invested at the start of the month and grows at the
// expected yearly return ÷ 12 per month, the convention Indian SIP calculators use:
//   FV = P × ((1 + i)^n − 1) ÷ i × (1 + i)
// Optional: a starting lump sum, and a yearly step-up of the SIP amount.

export type SipInputs = {
  amt: number;
  rate: number;
  years: number;
  stepUp: number; // % increase in the SIP each year
  lump: number; // one-time amount invested at the start
  inflation: number;
};

export type SipYear = { year: number; sip: number; invested: number; value: number; gains: number; real: number };

export type SipResult = { rows: SipYear[]; invested: number; value: number; gains: number; real: number };

export const SIP_DEFAULTS: SipInputs = {
  amt: 10000,
  rate: 12,
  years: 15,
  stepUp: 0,
  lump: 0,
  inflation: 6,
};

export function calcSip(s: SipInputs): SipResult {
  const i = s.rate / 1200;
  const n = Math.max(1, Math.round(s.years)) * 12;
  let sip = Math.max(0, s.amt);
  let bal = Math.max(0, s.lump);
  let invested = bal;
  const rows: SipYear[] = [];
  for (let m = 0; m < n; m++) {
    if (m > 0 && m % 12 === 0) sip *= 1 + s.stepUp / 100;
    bal += sip; invested += sip;
    bal *= 1 + i;
    if ((m + 1) % 12 === 0) {
      const year = (m + 1) / 12;
      rows.push({ year, sip, invested, value: bal, gains: bal - invested, real: bal / Math.pow(1 + s.inflation / 100, year) });
    }
  }
  const last = rows[rows.length - 1];
  return { rows, invested: last.invested, value: last.value, gains: last.gains, real: last.real };
}
