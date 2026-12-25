"use client";

import { useOptimistic } from "react";
import { QuickAdd } from "@/components/transactions/QuickAdd";
import {
  TransactionList,
  type ListTransaction,
} from "@/components/transactions/TransactionList";
import type { Category } from "@/types/category";
import type { Period } from "@/types/cycle";
import type { Transaction, TransactionType } from "@/types/transaction";
import type { Wallet } from "@/types/wallet";

type Props = {
  /** The page's list from the server, newest first. */
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  /** What the list shows: a new row only appears if it would match. */
  period: Period;
  filter: { type?: TransactionType; walletId?: string; categoryId?: string };
  /** The list URL with its period and filters; rows open `<listHref>&edit=<id>`. */
  listHref: string;
  /** Opens the side panel for a detailed new transaction. */
  detailsHref: string;
};

/**
 * The transaction list plus the quick-add bar, sharing one optimistic list:
 * a quick-added row shows at once (marked pending) while it saves. When the
 * save finishes, the server's refreshed `transactions` replace it with the
 * real row; if it fails, React drops the pending row by itself.
 */
export function TransactionsView({
  transactions,
  wallets,
  categories,
  period,
  filter,
  listHref,
  detailsHref,
}: Props) {
  const [shown, addPending] = useOptimistic(
    transactions as ListTransaction[],
    // Insert in date + time order, newest first, like the server's list.
    (list: ListTransaction[], row: ListTransaction) => {
      const at = list.findIndex(
        (t) => `${t.date} ${t.time}` <= `${row.date} ${row.time}`,
      );
      return at === -1
        ? [...list, row]
        : [...list.slice(0, at), row, ...list.slice(at)];
    },
  );

  /** Whether the list's period and filters would include this row. */
  function isVisible(t: Transaction) {
    if (t.date < period.startDate || t.date > period.endDate) return false;
    if (filter.type && t.type !== filter.type) return false;
    if (filter.walletId) {
      const walletIds =
        t.type === "transfer" ? [t.fromWalletId, t.toWalletId] : [t.walletId];
      if (!walletIds.includes(filter.walletId)) return false;
    }
    if (filter.categoryId) {
      if (t.type === "transfer" || t.categoryId !== filter.categoryId) {
        return false;
      }
    }
    return true;
  }

  return (
    <>
      <TransactionList
        transactions={shown}
        wallets={wallets}
        editHref={(id) =>
          `${listHref}${listHref.includes("?") ? "&" : "?"}edit=${encodeURIComponent(id)}`
        }
      />
      <QuickAdd
        wallets={wallets}
        categories={categories}
        detailsHref={detailsHref}
        // Called inside QuickAdd's transition, as useOptimistic requires.
        showPending={(t) => {
          if (isVisible(t)) addPending({ ...t, pending: true });
        }}
      />
    </>
  );
}
