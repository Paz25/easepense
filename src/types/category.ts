/** Transfers have no category, so only these two types do. */
export const CATEGORY_TYPES = ["expense", "income"] as const;
export type CategoryType = (typeof CATEGORY_TYPES)[number];

/** Budget groups on the dashboard; every expense category counts towards one. */
export const EXPENSE_GROUPS = ["Needs", "Wants", "Savings", "Other"] as const;
export type ExpenseGroup = (typeof EXPENSE_GROUPS)[number];

/**
 * Icons a category or wallet can use: keys stored in the database, drawn by
 * `CategoryIcon`. Adding one here makes TypeScript ask for its drawing there.
 */
export const CATEGORY_ICONS = [
  "utensils-crossed",
  "coffee",
  "cup-soda",
  "shopping-basket",
  "shopping-bag",
  "zap",
  "house",
  "hat-glasses",
  "heart-pulse",
  "car",
  "graduation-cap",
  "repeat",
  "gamepad-2",
  "hand-heart",
  "piggy-bank",
  "banknote",
  "receipt",
  "landmark",
  "ellipsis",
  "send",
  "briefcase",
  "gift",
  "trending-up",
  "hand-coins",
  "rotate-ccw",
  "percent",
  // Mostly for wallets
  "wallet",
  "credit-card",
  "smartphone",
  "coins",
  "circle-dollar-sign",
] as const;
export type CategoryIconName = (typeof CATEGORY_ICONS)[number];

/** Colours a category or wallet can use: the `cat-*` tokens in globals.css. */
export const CATEGORY_COLORS = [
  "red",
  "amber",
  "green",
  "teal",
  "blue",
  "violet",
  "pink",
  "brown",
  "gray",
] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export type Category = {
  id: string;
  type: CategoryType;
  name: string;
  icon: CategoryIconName;
  color: CategoryColor;
  /** Expense categories only. */
  group?: ExpenseGroup;
};

/** What the form provides; the data layer sets the id. */
export type CategoryInput = Omit<Category, "id">;

/** A category plus whether any transaction uses it (never stored). */
export type CategorySummary = Category & { used: boolean };
