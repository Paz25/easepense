export type Wallet = {
  id: string;
  name: string;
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
