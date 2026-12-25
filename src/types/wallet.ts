import type { CategoryColor, CategoryIconName } from "@/types/category";

export type Wallet = {
  id: string;
  name: string;
  /** Same icon and colour keys as categories, drawn by `CategoryIcon`. */
  icon: CategoryIconName;
  color: CategoryColor;
  /** Money in the wallet before its first recorded transaction. */
  openingBalance: number;
};

/** What the form provides; the data layer sets the id. */
export type WalletInput = Omit<Wallet, "id">;

/** A wallet plus figures computed from its transactions (never stored). */
export type WalletSummary = Wallet & {
  balance: number;
  transactionCount: number;
};
