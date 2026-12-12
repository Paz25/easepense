import type { Transaction } from "@/types/transaction";
import { addDays, periodLength } from "@/lib/cycle";
import type { Period } from "@/types/cycle";
import type { DailyPoint } from "@/types/summary";

/** Totals for a list of transactions (already filtered to one period). */
export function summarize(transactions: Transaction[]) {
  let income = 0;
  let spent = 0;
  const incomeTotals = new Map<string, number>();

  for (const t of transactions) {
    if (t.type === "CR") {
      income += t.amount;
      incomeTotals.set(
        t.category,
        (incomeTotals.get(t.category) ?? 0) + t.amount,
      );
    } else {
      spent += t.amount;
    }
  }

  const incomeByCategory = [...incomeTotals]
    .map(([category, amount]) => ({
      category,
      amount,
      share: income > 0 ? amount / income : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return { income, spent, incomeByCategory };
}

/** Spending for every day of the period, days without spending included. */
export function dailySpending(
  transactions: Transaction[],
  period: Period,
): DailyPoint[] {
  const byDate = new Map<string, number>();
  for (const t of transactions) {
    if (t.type === "DB") {
      byDate.set(t.date, (byDate.get(t.date) ?? 0) + t.amount);
    }
  }

  let cumulative = 0;
  return Array.from({ length: periodLength(period) }, (_, i) => {
    const date = addDays(period.startDate, i);
    const amount = byDate.get(date) ?? 0;
    cumulative += amount;
    return { date, amount, cumulative };
  });
}
