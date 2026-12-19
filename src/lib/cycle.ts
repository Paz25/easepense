import type {
  CycleRule,
  CycleSplit,
  ISODate,
  Period,
  YearMonth,
} from "@/types/cycle";

/** Day offsets from the start of the budget month where each period begins. */
const SPLIT_OFFSETS: Record<CycleSplit, number[]> = {
  month: [0],
  half: [0, 14],
  ten_days: [0, 10, 20],
  week: [0, 7, 14, 21],
};

const DAY_MS = 24 * 60 * 60 * 1000;

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** The whole calendar month, 1st to last day. */
function calendarMonth({ year, month }: YearMonth): Period {
  return {
    startDate: fromDayNumber(Date.UTC(year, month, 1) / DAY_MS),
    endDate: fromDayNumber(Date.UTC(year, month + 1, 0) / DAY_MS),
  };
}

/** startDay 31 in February becomes the 28th/29th. */
function clampDay(year: number, month: number, day: number) {
  return Math.min(day, daysInMonth(year, month));
}

/** Days since 1970-01-01, so date arithmetic is plain integer math. */
function toDayNumber(iso: ISODate) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

function fromDayNumber(n: number): ISODate {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** True for a real `YYYY-MM-DD` date (rejects "2026-02-31"). */
export function isISODate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    fromDayNumber(toDayNumber(value)) === value
  );
}

export function addDays(iso: ISODate, days: number): ISODate {
  return fromDayNumber(toDayNumber(iso) + days);
}

/** Today's date in the given time zone. */
export function todayIn(timeZone: string): ISODate {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The current time in the given time zone, "HH:mm" (24-hour). */
export function timeIn(timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

/** The period in `?from=&to=`, or today's period when missing or invalid. */
export function resolvePeriod(
  rule: CycleRule,
  { from, to }: { from?: string | string[]; to?: string | string[] },
  today: ISODate,
): Period {
  if (
    typeof from === "string" &&
    typeof to === "string" &&
    isISODate(from) &&
    isISODate(to) &&
    from <= to
  ) {
    return { startDate: from, endDate: to };
  }
  return getPeriod(rule, today);
}

export function monthOf(iso: ISODate): YearMonth {
  const [y, m] = iso.split("-").map(Number);
  return { year: y, month: m - 1 };
}

export function shiftMonth(
  { year, month }: YearMonth,
  delta: number,
): YearMonth {
  const d = new Date(Date.UTC(year, month + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

/** Day number of the first day of the budget month labelled by `ym`. */
function budgetMonthStart({ year, month }: YearMonth, startDay: number) {
  return Date.UTC(year, month, clampDay(year, month, startDay)) / DAY_MS;
}

/** The budget month a date falls in, labelled by the month it starts in. */
function budgetMonthOf(iso: ISODate, startDay: number): YearMonth {
  const ym = monthOf(iso);
  const day = Number(iso.slice(8, 10));
  return day >= clampDay(ym.year, ym.month, startDay) ? ym : shiftMonth(ym, -1);
}

/** Every report period of one budget month, in order. */
function periodsOfBudgetMonth(ym: YearMonth, rule: CycleRule): Period[] {
  const first = budgetMonthStart(ym, rule.startDay);
  const next = budgetMonthStart(shiftMonth(ym, 1), rule.startDay);
  const offsets = SPLIT_OFFSETS[rule.split];
  return offsets.map((offset, i) => ({
    startDate: fromDayNumber(first + offset),
    endDate: fromDayNumber(
      (i + 1 < offsets.length ? first + offsets[i + 1] : next) - 1,
    ),
  }));
}

/** The report period a date falls in. */
export function getPeriod(rule: CycleRule, iso: ISODate): Period {
  const periods = periodsOfBudgetMonth(budgetMonthOf(iso, rule.startDay), rule);
  return periods.find((p) => iso <= p.endDate)!;
}

const samePeriod = (a: Period, b: Period) =>
  a.startDate === b.startDate && a.endDate === b.endDate;

/**
 * The period right before (-1) or right after (1) the given one:
 * a whole calendar month moves by a month, a cycle period moves to the
 * neighbouring cycle period, and any other range moves by its own length.
 */
export function shiftPeriod(
  rule: CycleRule,
  period: Period,
  direction: -1 | 1,
): Period {
  const month = monthOf(period.startDate);
  if (samePeriod(period, calendarMonth(month))) {
    return calendarMonth(shiftMonth(month, direction));
  }

  if (samePeriod(period, getPeriod(rule, period.startDate))) {
    return getPeriod(
      rule,
      direction === 1
        ? addDays(period.endDate, 1)
        : addDays(period.startDate, -1),
    );
  }

  const offset = periodLength(period) * direction;
  return {
    startDate: addDays(period.startDate, offset),
    endDate: addDays(period.endDate, offset),
  };
}

/** Number of days in a period, both ends included. */
export function periodLength({ startDate, endDate }: Period) {
  return toDayNumber(endDate) - toDayNumber(startDate) + 1;
}

/** Days of the period up to and including today: 0 before it, full length after it. */
export function daysElapsed(period: Period, today: ISODate) {
  const n = toDayNumber(today) - toDayNumber(period.startDate) + 1;
  return Math.min(Math.max(n, 0), periodLength(period));
}

/**
 * The monthly budget prorated by day, e.g. 4.000.000 × 10 / 30 for a dekad
 * of a 30-day budget month. A custom range uses the month it startDates in.
 */
export function periodBudget(
  rule: CycleRule,
  period: Period,
  monthlyBudget: number,
) {
  const ym = budgetMonthOf(period.startDate, rule.startDay);
  const monthDays =
    budgetMonthStart(shiftMonth(ym, 1), rule.startDay) -
    budgetMonthStart(ym, rule.startDay);
  return Math.round((monthlyBudget * periodLength(period)) / monthDays);
}

/** Days of a month for a Monday-first calendar grid; `null` = leading blank. */
export function getMonthDays({ year, month }: YearMonth): (ISODate | null)[] {
  const first = Date.UTC(year, month, 1) / DAY_MS;
  const leadingBlanks = (new Date(first * DAY_MS).getUTCDay() + 6) % 7;
  const days = Array.from({ length: daysInMonth(year, month) }, (_, i) =>
    fromDayNumber(first + i),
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

const toDate = (iso: ISODate) => new Date(toDayNumber(iso) * DAY_MS);

/** "1 Nov – 30 Nov 2026", or "25 Dec 2026 – 24 Jan 2027" across years. */
export function formatRange({ startDate, endDate }: Period) {
  const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4);
  const from = (sameYear ? dayMonth : dayMonthYear).format(toDate(startDate));
  return `${from} – ${dayMonthYear.format(toDate(endDate))}`;
}
