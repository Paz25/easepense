import { ISODate } from "@/types/cycle";

export const TRANSACTION_TYPES = ["income", "expense", "transfer"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const EXPENSE_CATEGORIES = [
  "F&B",
  "Snack & Coffee",
  "Drink",
  "Groceries",
  "Shopping",
  "Utility",
  "Housing",
  "Health",
  "Transportation",
  "Education",
  "Subscription",
  "Entertainment",
  "Donation",
  "Investment & Saving",
  "Cash Out",
  "Admin Fee",
  "Tax",
  "Miscellaneous",
  "Account Transfer",
] as const;

export const INCOME_CATEGORIES = [
  "Salary",
  "Grant",
  "Saving",
  "Investment",
  "Cash In",
  "Reimburse",
  "Account Transfer",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

export const EXPENSE_GROUPS = ["Needs", "Wants", "Savings", "Other"] as const;
export type ExpenseGroup = (typeof EXPENSE_GROUPS)[number];

/** Which group each expense category counts towards. */
export const EXPENSE_GROUP_OF: Record<ExpenseCategory, ExpenseGroup> = {
  Housing: "Needs",
  Utility: "Needs",
  Groceries: "Needs",
  "F&B": "Needs",
  Transportation: "Needs",
  Health: "Needs",
  Education: "Needs",

  "Snack & Coffee": "Wants",
  Drink: "Wants",
  Shopping: "Wants",
  Entertainment: "Wants",
  Subscription: "Wants",

  "Investment & Saving": "Savings",

  Miscellaneous: "Other",
  "Cash Out": "Other",
  Donation: "Other",
  "Admin Fee": "Other",
  "Account Transfer": "Other",
  Tax: "Other",
};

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

export type IncomeTransaction = BaseTransaction & {
  type: "income";
  walletId: string;
  category: IncomeCategory;
};

export type ExpenseTransaction = BaseTransaction & {
  type: "expense";
  walletId: string;
  category: ExpenseCategory;
};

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

/** Fields the data layer sets itself; the user never provides them. */
type SystemField = "id" | "createdAt" | "deletedAt";

/**
 * A transaction without its system fields: what create and update receive
 * from the form. `T extends unknown` applies Omit to each member of the union
 * separately, so income/expense/transfer stay distinct.
 */
type WithoutSystemFields<T> = T extends unknown ? Omit<T, SystemField> : never;
export type TransactionInput = WithoutSystemFields<Transaction>;
