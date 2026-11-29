import type { Cycle, YearMonth } from "@/types/cycle";

const DAY_MS = 24 * 60 * 60 * 1000;

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** startDay 31 in February becomes the 28th/29th. */
function clampDay(year: number, month: number, day: number) {
  return Math.min(day, daysInMonth(year, month));
}

/** Today's date in the given time zone. */
export function todayIn(timeZone: string): YearMonth & { day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month") - 1, day: get("day") };
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const d = new Date(Date.UTC(year, month + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

/**
 * The cycle labelled by `ym` runs from `startDay` of that month
 * to the day before `startDay` of the next month.
 */
export function getCycle(ym: YearMonth, startDay = 1): Cycle {
  const next = shiftMonth(ym, 1);
  const start = new Date(
    Date.UTC(ym.year, ym.month, clampDay(ym.year, ym.month, startDay)),
  );
  const nextStart = new Date(
    Date.UTC(next.year, next.month, clampDay(next.year, next.month, startDay)),
  );
  return { start, end: new Date(nextStart.getTime() - DAY_MS) };
}

/** Which cycle a given day falls in. */
export function getCycleMonth(
  today: YearMonth & { day: number },
  startDay = 1,
): YearMonth {
  return today.day >= clampDay(today.year, today.month, startDay)
    ? { year: today.year, month: today.month }
    : shiftMonth(today, -1);
}

/** Works for the date-only (UTC midnight) dates used throughout this file. */
export function isSameDay(a: Date, b: Date) {
  return a.getTime() === b.getTime();
}

/** Days of a month for a Monday-first calendar grid; `null` = leading blank. */
export function getMonthDays({ year, month }: YearMonth): (Date | null)[] {
  const leadingBlanks = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = Array.from(
    { length: daysInMonth(year, month) },
    (_, i) => new Date(Date.UTC(year, month, i + 1)),
  );
  return [...Array<null>(leadingBlanks).fill(null), ...days];
}

const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "November 2026" */
export function formatMonth({ year, month }: YearMonth) {
  return monthYear.format(new Date(Date.UTC(year, month, 1)));
}

const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dayMonthYear = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "1 Nov – 30 Nov 2026", or "25 Dec 2026 – 24 Jan 2027" across years. */
export function formatRange({ start, end }: Cycle) {
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const from = (sameYear ? dayMonth : dayMonthYear).format(start);
  return `${from} – ${dayMonthYear.format(end)}`;
}
