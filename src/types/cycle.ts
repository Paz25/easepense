// /** A calendar month; `month` is 0-based (0 = January). */
export type YearMonth = { year: number; month: number };

export type ISODate = string;

export type CycleSplit = "month" | "half" | "ten_days" | "week";
export type CycleRule = { startDay: number; split: CycleSplit };

export type Period = { startDate: ISODate; endDate: ISODate };
