/** A calendar month; `month` is 0-based (0 = January), like `Date`. */
export type YearMonth = { year: number; month: number };

/** One budget cycle. Both dates are inclusive and date-only (UTC midnight). */
export type Cycle = { start: Date; end: Date };
