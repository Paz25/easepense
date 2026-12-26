import { EXPENSE_GROUPS, type ExpenseGroup } from "@/types/category";
import type { Transaction } from "@/types/transaction";
import { addDays, periodLength } from "@/lib/cycle";
import type { Period } from "@/types/cycle";
import type { CategoryShare, DailyPoint, GroupShare } from "@/types/summary";

/**
 * Totals for a list of transactions (already filtered to one period).
 * With `walletId`, transfers into and out of that wallet are summed too;
 * without it (all wallets) they cancel out, so both stay 0.
 */
export function summarize(transactions: Transaction[], walletId?: string) {
  let income = 0;
  let spent = 0;
  let transferIn = 0;
  let transferOut = 0;
  const incomeTotals = new Map<string, number>();
  const expenseTotals = new Map<string, number>();

  const groupTotals: Record<ExpenseGroup, number> = {
    Needs: 0,
    Wants: 0,
    Savings: 0,
    Other: 0,
  };

  for (const t of transactions) {
    if (t.type === "income") {
      income += t.amount;
      const name = t.category.name;
      incomeTotals.set(name, (incomeTotals.get(name) ?? 0) + t.amount);
    } else if (t.type === "expense") {
      spent += t.amount;

      const name = t.category.name;
      expenseTotals.set(name, (expenseTotals.get(name) ?? 0) + t.amount);
      // The database requires a group on every expense category; "Other"
      // only guards the type, which can't express that.
      groupTotals[t.category.group ?? "Other"] += t.amount;
    } else if (walletId) {
      // Only transfers reach here.
      if (t.toWalletId === walletId) transferIn += t.amount;
      if (t.fromWalletId === walletId) transferOut += t.amount;
    }
  }

  return {
    income,
    spent,
    transferIn,
    transferOut,
    incomeByCategory: rankCategories(incomeTotals, income),
    expenseByCategory: rankCategories(expenseTotals, spent),
    expenseByGroup: EXPENSE_GROUPS.map(
      (group): GroupShare => ({
        group,
        amount: groupTotals[group],
        share: spent > 0 ? groupTotals[group] / spent : 0,
      }),
    ),
  };
}

/** Spending for every day of the period, days without spending included. */
export function dailySpending(
  transactions: Transaction[],
  period: Period,
): DailyPoint[] {
  const byDate = new Map<string, number>();
  for (const t of transactions) {
    if (t.type === "expense") {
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

/** Categories with their share of the total, largest first. */
function rankCategories(
  totals: Map<string, number>,
  total: number,
): CategoryShare[] {
  return [...totals]
    .map(([category, amount]) => ({
      category,
      amount,
      share: total > 0 ? amount / total : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/** The first `limit - 1` categories, the rest summed into "Other". */
export function topWithOther(
  items: CategoryShare[],
  limit: number,
): CategoryShare[] {
  if (items.length <= limit) return items;
  const rest = items.slice(limit - 1);
  return [
    ...items.slice(0, limit - 1),
    {
      category: "Other",
      amount: rest.reduce((sum, c) => sum + c.amount, 0),
      share: rest.reduce((sum, c) => sum + c.share, 0),
    },
  ];
}
