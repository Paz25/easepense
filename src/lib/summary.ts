import {
  EXPENSE_GROUPS,
  EXPENSE_GROUP_OF,
  type ExpenseGroup,
  type Transaction,
} from "@/types/transaction";
import { addDays, periodLength } from "@/lib/cycle";
import type { Period } from "@/types/cycle";
import type { CategoryShare, DailyPoint, GroupShare } from "@/types/summary";
import type { Wallet, WalletSummary } from "@/types/wallet";

/** Totals for a list of transactions (already filtered to one period). */
export function summarize(transactions: Transaction[]) {
  let income = 0;
  let spent = 0;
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
      incomeTotals.set(
        t.category,
        (incomeTotals.get(t.category) ?? 0) + t.amount,
      );
    } else if (t.type === "expense") {
      spent += t.amount;

      expenseTotals.set(
        t.category,
        (expenseTotals.get(t.category) ?? 0) + t.amount,
      );

      groupTotals[EXPENSE_GROUP_OF[t.category]] += t.amount;
    }
  }

  return {
    income,
    spent,
    incomeByCategory: rankCategories(incomeTotals, income),
    expenseByCategory: rankCategories(expenseTotals, spent),
    expenseByGroup: EXPENSE_GROUPS.map((group): GroupShare => ({
      group,
      amount: groupTotals[group],
      share: spent > 0 ? groupTotals[group] / spent : 0,
    })),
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

/**
 * Each wallet's current balance (opening + income − expenses ± transfers) and
 * how many transactions touch it. Pass every active transaction, any date.
 */
export function summarizeWallets(
  wallets: Wallet[],
  transactions: Transaction[],
): WalletSummary[] {
  const byId = new Map(
    wallets.map((w) => [
      w.id,
      { ...w, balance: w.openingBalance, transactionCount: 0 },
    ]),
  );
  /** Moves `amount` into (or, negative, out of) a wallet and counts it. */
  const add = (walletId: string, amount: number) => {
    const wallet = byId.get(walletId);
    if (!wallet) return; // a wallet that no longer exists
    wallet.balance += amount;
    wallet.transactionCount += 1;
  };

  for (const t of transactions) {
    if (t.type === "income") add(t.walletId, t.amount);
    else if (t.type === "expense") add(t.walletId, -t.amount);
    else {
      add(t.fromWalletId, -t.amount);
      add(t.toWalletId, t.amount);
    }
  }
  // A Map keeps insertion order, so this is the wallets' own order.
  return [...byId.values()];
}
