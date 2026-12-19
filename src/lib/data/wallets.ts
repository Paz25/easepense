import type { Wallet, WalletInput, WalletSummary } from "@/types/wallet";
import { createClient, isUuid } from "@/lib/supabase";

type Row = { id: string; name: string; opening_balance: number };

const toWallet = (r: Row): Wallet => ({
  id: r.id,
  name: r.name,
  openingBalance: r.opening_balance,
});

/** All wallets, in the order they were added. */
export async function listWallets(): Promise<Wallet[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallets")
    .select("id, name, opening_balance")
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
    .select("id, name, opening_balance, balance, transaction_count")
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
    .insert({ name: input.name, opening_balance: input.openingBalance })
    .select("id, name, opening_balance")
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
    .update({ name: input.name, opening_balance: input.openingBalance })
    .eq("id", id)
    .select("id, name, opening_balance")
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
