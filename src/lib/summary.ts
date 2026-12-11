import type { Transaction } from "@/types/transaction";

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
