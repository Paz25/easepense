import type { Period } from "@/types/cycle";
import type {
  ExpenseCategory,
  IncomeCategory,
  Transaction,
  TransactionInput,
  TransactionType,
} from "@/types/transaction";
import { MOCK_TRANSACTIONS } from "@/lib/mock/transaction";

// In-memory store seeded from mock data. It lives on globalThis so dev hot
// reload doesn't wipe it; restarting the server does. To move to a real
// database, rewrite these function bodies. Their signatures stay the same.
const store = globalThis as typeof globalThis & {
  __transactions?: Transaction[];
};

function rows(): Transaction[] {
  return (store.__transactions ??= [...MOCK_TRANSACTIONS]);
}

/** Optional narrowing for `listTransactions`; a missing field means "any". */
export type TransactionFilter = {
  type?: TransactionType;
  /** Matches income/expense on that wallet, and transfers from or to it. */
  walletId?: string;
  /** Transfers have no category, so they never match one. */
  category?: ExpenseCategory | IncomeCategory;
};

/** The row with this id, unless it doesn't exist or was deleted. */
function findActive(id: string): Transaction | undefined {
  return rows().find((t) => t.id === id && !t.deletedAt);
}

/**
 * Transactions dated inside the period that match `filter`, newest first.
 * Equal date + time: the one saved last comes first; `id` makes the order
 * fixed even if two were saved in the same millisecond.
 */
export async function listTransactions(
  period: Period,
  filter: TransactionFilter = {},
): Promise<Transaction[]> {
  return rows()
    .filter((t) => {
      if (t.deletedAt) return false;
      if (t.date < period.startDate || t.date > period.endDate) return false;
      if (filter.type && t.type !== filter.type) return false;
      if (filter.walletId) {
        const walletIds =
          t.type === "transfer" ? [t.fromWalletId, t.toWalletId] : [t.walletId];
        if (!walletIds.includes(filter.walletId)) return false;
      }
      if (
        filter.category &&
        (t.type === "transfer" || t.category !== filter.category)
      ) {
        return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.time.localeCompare(a.time) ||
        b.createdAt.localeCompare(a.createdAt) ||
        b.id.localeCompare(a.id),
    );
}

/** Every active transaction, any date: the input for wallet balances. */
export async function listAllTransactions(): Promise<Transaction[]> {
  return rows().filter((t) => !t.deletedAt);
}

/**
 * Whether any transaction uses this wallet, deleted ones included: restoring
 * a deleted transaction later must not leave it pointing at nothing.
 */
export async function isWalletUsed(walletId: string): Promise<boolean> {
  return rows().some((t) =>
    (t.type === "transfer"
      ? [t.fromWalletId, t.toWalletId]
      : [t.walletId]
    ).includes(walletId),
  );
}

export async function getTransaction(
  id: string,
): Promise<Transaction | undefined> {
  return findActive(id);
}

export async function createTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  const transaction: Transaction = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  store.__transactions = [...rows(), transaction];
  return transaction;
}

/**
 * Replaces the user's fields, so changing its type drops the old ones. Keeps
 * `createdAt`: an edit doesn't move the row among same-time transactions.
 */
export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Transaction | undefined> {
  const existing = findActive(id);
  if (!existing) return undefined;
  const transaction: Transaction = {
    ...input,
    id,
    createdAt: existing.createdAt,
  };
  store.__transactions = rows().map((t) => (t.id === id ? transaction : t));
  return transaction;
}

/** Soft delete: stamps `deletedAt` and keeps the row, hidden from reads. */
export async function deleteTransaction(id: string): Promise<void> {
  const deletedAt = new Date().toISOString();
  store.__transactions = rows().map((t) =>
    t.id === id && !t.deletedAt ? { ...t, deletedAt } : t,
  );
}
