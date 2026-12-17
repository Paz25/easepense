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
  date: string;
  amount: number;
  description: string;
};

export type Transaction =
  | (BaseTransaction & { type: "CR"; category: IncomeCategory })
  | (BaseTransaction & { type: "DB"; category: ExpenseCategory });
