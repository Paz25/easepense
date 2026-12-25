import type { Period } from "@/types/cycle";
import type {
  Transaction,
  TransactionInput,
  TransactionType,
} from "@/types/transaction";
import {
  CATEGORY_COLUMNS,
  toCategory,
  type CategoryRow,
} from "@/lib/data/categories";
import { createClient, isUuid } from "@/lib/supabase";

/** Optional narrowing for `listTransactions`; a missing field means "any". */
export type TransactionFilter = {
  type?: TransactionType;
  /** Matches income/expense on that wallet, and transfers from or to it. */
  walletId?: string;
  /** A category id. Transfers have no category (null), so they never match. */
  categoryId?: string;
};

/** A `transactions` row as Supabase returns it. */
type Row = {
  id: string;
  type: TransactionType;
  date: string;
  time: string;
  name: string;
  amount: number;
  note: string | null;
  image_url: string | null;
  wallet_id: string | null;
  category_id: string | null;
  /** Joined through `category_id` (see SELECT); null for transfers. */
  category: CategoryRow | null;
  from_wallet_id: string | null;
  to_wallet_id: string | null;
  created_at: string;
  deleted_at: string | null;
};

/**
 * Every column plus the category it points at, joined in the same query
 * (PostgREST follows the `category_id` foreign key).
 */
const SELECT = `*, category:categories(${CATEGORY_COLUMNS})`;

/** Database row → app type. The table's check constraint guarantees the `!`s. */
function toTransaction(r: Row): Transaction {
  const base = {
    id: r.id,
    date: r.date,
    time: r.time.slice(0, 5), // Postgres returns "09:00:00"; the app uses "09:00"
    name: r.name,
    amount: r.amount,
    note: r.note ?? undefined,
    imageUrl: r.image_url ?? undefined,
    createdAt: r.created_at,
    deletedAt: r.deleted_at ?? undefined,
  };
  if (r.type === "transfer") {
    return {
      ...base,
      type: "transfer",
      fromWalletId: r.from_wallet_id!,
      toWalletId: r.to_wallet_id!,
    };
  }
  return {
    ...base,
    type: r.type,
    walletId: r.wallet_id!,
    categoryId: r.category_id!,
    category: toCategory(r.category!),
  };
}

/**
 * App input → database columns. Every column is set, null when unused, so an
 * update that changes the type clears the old type's fields.
 */
function toRow(input: TransactionInput) {
  const transfer = input.type === "transfer";
  return {
    type: input.type,
    date: input.date,
    time: input.time,
    name: input.name,
    amount: input.amount,
    note: input.note ?? null,
    image_url: input.imageUrl ?? null,
    wallet_id: transfer ? null : input.walletId,
    category_id: transfer ? null : input.categoryId,
    from_wallet_id: transfer ? input.fromWalletId : null,
    to_wallet_id: transfer ? input.toWalletId : null,
  };
}

/** Form field per foreign key, for `InvalidReferenceError`. */
const FIELD_OF_KEY = {
  transactions_wallet_fkey: "walletId",
  transactions_from_wallet_fkey: "fromWalletId",
  transactions_to_wallet_fkey: "toWalletId",
  transactions_category_fkey: "categoryId",
} as const;

/**
 * Thrown by create/update when a wallet or category id isn't one of the
 * user's (or not of the transaction's type): the database's foreign keys
 * check that, so the action needn't read the lists first. `field` is the form
 * field to show the error on.
 */
export class InvalidReferenceError extends Error {
  constructor(readonly field: (typeof FIELD_OF_KEY)[keyof typeof FIELD_OF_KEY]) {
    super(`Invalid ${field}`);
  }
}

/**
 * Turns a foreign key violation (Postgres 23503, the constraint's name in the
 * message) into an `InvalidReferenceError`; any other error is returned as is.
 */
function referenceError(error: { code: string; message: string }) {
  if (error.code !== "23503") return error;
  const key = Object.keys(FIELD_OF_KEY).find((k) =>
    error.message.includes(`"${k}"`),
  ) as keyof typeof FIELD_OF_KEY | undefined;
  return key ? new InvalidReferenceError(FIELD_OF_KEY[key]) : error;
}

/** PostgREST filter: the wallet is the transaction's wallet or either end of a transfer. */
const usesWallet = (id: string) =>
  `wallet_id.eq.${id},from_wallet_id.eq.${id},to_wallet_id.eq.${id}`;

/**
 * Transactions dated inside the period that match `filter`, newest first.
 * Equal date + time: the one saved last comes first; `id` makes the order
 * fixed even if two were saved in the same millisecond.
 */
export async function listTransactions(
  period: Period,
  filter: TransactionFilter = {},
): Promise<Transaction[]> {
  if (filter.walletId && !isUuid(filter.walletId)) return [];
  if (filter.categoryId && !isUuid(filter.categoryId)) return [];
  const supabase = await createClient();
  let query = supabase
    .from("transactions")
    .select(SELECT)
    .is("deleted_at", null)
    .gte("date", period.startDate)
    .lte("date", period.endDate);
  if (filter.type) query = query.eq("type", filter.type);
  if (filter.walletId) query = query.or(usesWallet(filter.walletId));
  if (filter.categoryId) query = query.eq("category_id", filter.categoryId);

  const { data, error } = await query
    .order("date", { ascending: false })
    .order("time", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  return (data as Row[]).map(toTransaction);
}

/**
 * Whether any transaction uses this wallet, deleted ones included: restoring
 * a deleted transaction later must not leave it pointing at nothing.
 */
export async function isWalletUsed(walletId: string): Promise<boolean> {
  if (!isUuid(walletId)) return false;
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .or(usesWallet(walletId));
  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function getTransaction(
  id: string,
): Promise<Transaction | undefined> {
  if (!isUuid(id)) return undefined;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(SELECT)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data ? toTransaction(data as Row) : undefined;
}

export async function createTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .insert(toRow(input))
    .select(SELECT)
    .single();
  if (error) throw referenceError(error);
  return toTransaction(data as Row);
}

/**
 * Replaces the user's fields, so changing its type drops the old ones. Keeps
 * `created_at`: an edit doesn't move the row among same-time transactions.
 */
export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Transaction | undefined> {
  if (!isUuid(id)) return undefined;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .update(toRow(input))
    .eq("id", id)
    .is("deleted_at", null)
    .select(SELECT)
    .maybeSingle();
  if (error) throw referenceError(error);
  return data ? toTransaction(data as Row) : undefined;
}

/** Soft delete: stamps `deleted_at` and keeps the row, hidden from reads. */
export async function deleteTransaction(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("transactions")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null);
  if (error) throw error;
}
