import type { CategoryColor, CategoryIconName } from "@/types/category";
import type { Wallet, WalletInput, WalletSummary } from "@/types/wallet";
import { createClient, isUuid } from "@/lib/supabase";

type Row = {
  id: string;
  name: string;
  opening_balance: number;
  icon: string;
  color: string;
};

/** The columns `Row` needs (the `wallet_summaries` view has them too). */
const COLUMNS = "id, name, opening_balance, icon, color";

/**
 * Database row → app type. Icon and colour are plain text in the database;
 * `CategoryIcon` draws a neutral circle for a key it doesn't know.
 */
const toWallet = (r: Row): Wallet => ({
  id: r.id,
  name: r.name,
  openingBalance: r.opening_balance,
  icon: r.icon as CategoryIconName,
  color: r.color as CategoryColor,
});

/** App input → the columns the user may change. */
const toRow = (input: WalletInput) => ({
  name: input.name,
  opening_balance: input.openingBalance,
  icon: input.icon,
  color: input.color,
});

/** All wallets, in the order they were added. */
export async function listWallets(): Promise<Wallet[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallets")
    .select(COLUMNS)
    .order("created_at")
    .order("id");
  if (error) throw error;
  return (data as Row[]).map(toWallet);
}

/** Wallets with their current balance and transaction count (the `wallet_summaries` view). */
export async function listWalletSummaries(): Promise<WalletSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallet_summaries")
    .select(`${COLUMNS}, balance, transaction_count`)
    .order("created_at")
    .order("id");
  if (error) throw error;
  return (data as (Row & { balance: number; transaction_count: number })[]).map(
    (r) => ({
      ...toWallet(r),
      balance: r.balance,
      transactionCount: r.transaction_count,
    }),
  );
}

export async function createWallet(input: WalletInput): Promise<Wallet> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallets")
    .insert(toRow(input))
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return toWallet(data as Row);
}

/** Replaces the wallet's fields; `undefined` if it doesn't exist. */
export async function updateWallet(
  id: string,
  input: WalletInput,
): Promise<Wallet | undefined> {
  if (!isUuid(id)) return undefined;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallets")
    .update(toRow(input))
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw error;
  return data ? toWallet(data as Row) : undefined;
}

/**
 * Hard delete. Callers must check `isWalletUsed` first (it gives the friendly
 * message); the foreign keys refuse a used wallet anyway.
 */
export async function deleteWallet(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("wallets").delete().eq("id", id);
  if (error) throw error;
}
