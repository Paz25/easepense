import type { Wallet, WalletInput, WalletSummary } from "@/types/wallet";
import { MOCK_WALLETS } from "@/lib/mock/wallet";
import { listAllTransactions } from "@/lib/data/transactions";
import { summarizeWallets } from "@/lib/summary";

// In-memory store seeded from mock data, like transactions: it lives on
// globalThis so dev hot reload doesn't wipe it. To move to a real database,
// rewrite these function bodies; their signatures stay the same.
const store = globalThis as typeof globalThis & { __wallets?: Wallet[] };

function rows(): Wallet[] {
  return (store.__wallets ??= [...MOCK_WALLETS]);
}

/** All wallets, in the order they were added. */
export async function listWallets(): Promise<Wallet[]> {
  return rows();
}

/**
 * Wallets with their current balance and transaction count, in display
 * order. With a database this becomes one aggregate (GROUP BY) query.
 */
export async function listWalletSummaries(): Promise<WalletSummary[]> {
  const [wallets, transactions] = await Promise.all([
    listWallets(),
    listAllTransactions(),
  ]);
  return summarizeWallets(wallets, transactions);
}

export async function createWallet(input: WalletInput): Promise<Wallet> {
  const wallet: Wallet = { ...input, id: crypto.randomUUID() };
  store.__wallets = [...rows(), wallet];
  return wallet;
}

/** Replaces the wallet's fields; `undefined` if it doesn't exist. */
export async function updateWallet(
  id: string,
  input: WalletInput,
): Promise<Wallet | undefined> {
  if (!rows().some((w) => w.id === id)) return undefined;
  const wallet: Wallet = { ...input, id };
  store.__wallets = rows().map((w) => (w.id === id ? wallet : w));
  return wallet;
}

/**
 * Hard delete. Callers must check `isWalletUsed` first: only a wallet with no
 * transactions (deleted ones included) may go, so there is no history to keep.
 */
export async function deleteWallet(id: string): Promise<void> {
  store.__wallets = rows().filter((w) => w.id !== id);
}
