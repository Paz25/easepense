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

type BaseTransaction = {
  id: string;
  date: string;
  amount: number;
  description: string;
};

export type Transaction =
  | (BaseTransaction & { type: "CR"; category: IncomeCategory })
  | (BaseTransaction & { type: "DB"; category: ExpenseCategory });
