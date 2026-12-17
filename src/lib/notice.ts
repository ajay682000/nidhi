// Notice period: when your last working day falls, and what it costs to leave sooner.
// The full notice runs from the resignation date for N days or N months. Leave you're
// allowed to set against it, and days you buy out, both bring the last day forward.

export type NoticeUnit = "d" | "m";
export type NoticeStart = "next" | "same";

export type NoticeInputs = {
  resign: string; // ISO date; "" means today
  unit: NoticeUnit;
  n: number; // notice length in days or months
  start: NoticeStart; // next: notice starts the day after you resign; same: resignation day is day 1
  leave: number; // leave days set off against the notice
  buyout: number; // days bought out
  salary: number; // monthly salary the buyout is worked out on (basic or gross, per your policy)
  basis: number; // days in a "month" for the daily rate: 30 or 26
};

export const NOTICE_DEFAULTS: NoticeInputs = {
  resign: "",
  unit: "d",
  n: 60,
  start: "next",
  leave: 0,
  buyout: 0,
  salary: 50000,
  basis: 30,
};

export type NoticeResult = {
  resign: Date;
  start: Date; // first day of notice
  fullEnd: Date; // last day if you serve it all
  lwd: Date; // last working day after leave and buyout
  noticeDays: number; // calendar days in the full notice
  leave: number; // leave days actually used (capped)
  buyout: number; // buyout days actually used (capped)
  serveDays: number; // days you still have to be on the rolls and working
  daily: number; // buyout rate a day
  buyoutCost: number;
  fullBuyoutCost: number; // to leave right away, with leave set off
  weekend: boolean; // last working day is a Saturday or Sunday
  daysLeft: number; // from today to the last working day, inclusive; 0 once it has passed
  served: number; // notice days already behind you today
  valid: boolean;
};

const DAY = 864e5;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Same day n months on, or the month's last day if that day doesn't exist (31 Jan + 1 month = 28 Feb). */
export const addMonths = (d: Date, n: number) => {
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), last));
};
/** Whole calendar days from a to b (b − a). */
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);

export function calcNotice(s: NoticeInputs, resign: Date, today: Date): NoticeResult {
  const n = Math.max(0, Math.round(s.n || 0));
  const start = s.start === "next" ? addDays(resign, 1) : resign;
  // the last day of the full notice
  const fullEnd = n === 0 ? resign : s.unit === "d" ? addDays(start, n - 1) : addDays(addMonths(start, n), -1);
  const noticeDays = n === 0 ? 0 : daysBetween(start, fullEnd) + 1;

  const leave = Math.min(noticeDays, Math.max(0, Math.round(s.leave || 0)));
  const buyout = Math.min(noticeDays - leave, Math.max(0, Math.round(s.buyout || 0)));
  const serveDays = noticeDays - leave - buyout;
  const lwd = serveDays > 0 ? addDays(start, serveDays - 1) : resign;

  const daily = Math.max(0, s.salary || 0) / (s.basis > 0 ? s.basis : 30);
  const daysLeft = Math.max(0, daysBetween(today, lwd) + 1);
  const served = Math.min(noticeDays, Math.max(0, daysBetween(start, today) + 1));

  return {
    resign, start, fullEnd, lwd, noticeDays, leave, buyout, serveDays,
    daily, buyoutCost: daily * buyout, fullBuyoutCost: daily * (noticeDays - leave),
    weekend: lwd.getDay() === 0 || lwd.getDay() === 6,
    daysLeft, served, valid: n > 0,
  };
}
