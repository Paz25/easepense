import type { ISODate } from "@/types/cycle";

/** One day of a period's spending. */
export type DailyPoint = {
  date: ISODate;
  /** Spent on this day. */
  amount: number;
  /** Spent from the start of the period up to and including this day. */
  cumulative: number;
};
