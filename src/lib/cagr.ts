// CAGR (compound annual growth rate) and its two inverses.
//   CAGR      = (end / start)^(1 / years) − 1
//   end value = start × (1 + CAGR)^years
//   years     = ln(end / start) / ln(1 + CAGR)

export type CagrMode = "rate" | "end" | "time";

export type CagrInputs = {
  mode: CagrMode;
  start: number;
  end: number;
  years: number;
  months: number;
  rate: number; // %, used in "end" and "time" modes
  inflation: number; // %
  fd: number; // % a year, for comparison
};

export type CagrResult = {
  ok: boolean;
  error?: string;
  start: number;
  end: number;
  years: number; // decimal years
  rate: number; // as a fraction, e.g. 0.12
  absolute: number; // total return as a fraction
  multiple: number;
  real: number; // inflation-adjusted CAGR, fraction
  doubling: number | null; // years to double at this rate
  path: { t: number; v: number }[]; // value at each whole year (and the end)
  fdEnd: number;
  inflEnd: number; // start grown at inflation: what you need to just keep up
};

export const CAGR_DEFAULTS: CagrInputs = {
  mode: "rate",
  start: 100000,
  end: 250000,
  years: 7,
  months: 0,
  rate: 12,
  inflation: 6,
  fd: 7,
};

export const cagrOf = (start: number, end: number, years: number) => Math.pow(end / start, 1 / years) - 1;

export function calcCagr(s: CagrInputs): CagrResult {
  const bad = (error: string): CagrResult => ({
    ok: false, error, start: s.start, end: s.end, years: 0, rate: 0, absolute: 0, multiple: 0, real: 0,
    doubling: null, path: [], fdEnd: 0, inflEnd: 0,
  });
  const start = s.start;
  if (!(start > 0)) return bad("The starting value must be more than zero.");

  let years = s.years + s.months / 12;
  let end = s.end;
  let rate = s.rate / 100;

  if (s.mode === "rate") {
    if (!(years > 0)) return bad("The period must be more than zero.");
    if (end < 0) return bad("The final value can't be negative.");
    rate = end === 0 ? -1 : cagrOf(start, end, years);
  } else if (s.mode === "end") {
    if (!(years > 0)) return bad("The period must be more than zero.");
    if (rate <= -1) return bad("The growth rate must be above −100%.");
    end = start * Math.pow(1 + rate, years);
  } else {
    if (!(end > 0)) return bad("The target must be more than zero.");
    if (rate <= -1 || rate === 0) return bad("Enter a growth rate other than 0%.");
    if (end === start) years = 0;
    else {
      years = Math.log(end / start) / Math.log(1 + rate);
      if (!(years > 0) || !isFinite(years)) {
        return bad(end > start ? "At a negative rate, the value never grows to the target." : "At a positive rate, the value never falls to the target.");
      }
    }
  }

  const path: { t: number; v: number }[] = [];
  const whole = Math.floor(years + 1e-9);
  for (let t = 0; t <= whole; t++) path.push({ t, v: start * Math.pow(1 + rate, t) });
  if (years - whole > 1e-6) path.push({ t: years, v: end });

  const infl = s.inflation / 100;
  return {
    ok: true, start, end, years, rate,
    absolute: end / start - 1,
    multiple: end / start,
    real: (1 + rate) / (1 + infl) - 1,
    doubling: rate > 0 ? Math.log(2) / Math.log(1 + rate) : null,
    path,
    fdEnd: start * Math.pow(1 + s.fd / 100, years),
    inflEnd: start * Math.pow(1 + infl, years),
  };
}

/** "7 years 3 months" from decimal years. */
export function fmtYears(y: number) {
  let yr = Math.floor(y + 1e-9);
  let mo = Math.round((y - yr) * 12);
  if (mo === 12) { yr += 1; mo = 0; }
  const parts = [];
  if (yr) parts.push(`${yr} ${yr === 1 ? "year" : "years"}`);
  if (mo) parts.push(`${mo} ${mo === 1 ? "month" : "months"}`);
  return parts.join(" ") || "0 months";
}
