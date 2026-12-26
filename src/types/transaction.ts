import type { Category } from "@/types/category";
import type { ISODate } from "@/types/cycle";

export const TRANSACTION_TYPES = ["income", "expense", "transfer"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

type BaseTransaction = {
  id: string;
  date: ISODate;
  time: string;
  name: string;
  amount: number;
  note?: string;
  imageUrl?: string;
  /** When it was saved (ISO-8601 UTC); breaks ties between equal date + time. */
  createdAt: string;
  /** When it was deleted (ISO-8601 UTC). Deleted rows are kept but hidden. */
  deletedAt?: string;
};

/** Income and expense: money in or out of one wallet, under a category. */
type CategorizedTransaction = BaseTransaction & {
  walletId: string;
  categoryId: string;
  /** The category `categoryId` points at, read along with the transaction. */
  category: Category;
};

export type IncomeTransaction = CategorizedTransaction & { type: "income" };

export type ExpenseTransaction = CategorizedTransaction & { type: "expense" };

/** Money moved between two of the user's own wallets: neither income nor spending. */
export type TransferTransaction = BaseTransaction & {
  type: "transfer";
  fromWalletId: string;
  toWalletId: string;
};

export type Transaction =
  | IncomeTransaction
  | ExpenseTransaction
  | TransferTransaction;

/**
 * Fields the data layer sets or reads itself; the user never provides them
 * (the form picks a `categoryId`, the full `category` comes from the join).
 */
type SystemField = "id" | "createdAt" | "deletedAt" | "category";

/**
 * A transaction without its system fields: what create and update receive
 * from the form. `T extends unknown` applies Omit to each member of the union
 * separately, so income/expense/transfer stay distinct.
 */
type WithoutSystemFields<T> = T extends unknown ? Omit<T, SystemField> : never;
export type TransactionInput = WithoutSystemFields<Transaction>;
