import type { ISODate } from "@/types/cycle";
import type { ExpenseGroup } from "@/types/transaction";

/** An expense group's total within a period. */
export type GroupShare = {
  group: ExpenseGroup;
  amount: number;
  /** Share of all spending, 0–1. */
  share: number;
};

/** One day of a period's spending. */
export type DailyPoint = {
  date: ISODate;
  /** Spent on this day. */
  amount: number;
  /** Spent from the start of the period up to and including this day. */
  cumulative: number;
};

/** A category's total within a period. */
export type CategoryShare = {
  category: string;
  amount: number;
  /** Share of that transaction type's total, 0–1. */
  share: number;
};
