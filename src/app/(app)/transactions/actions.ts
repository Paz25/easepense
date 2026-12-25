"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { isISODate, timeIn, todayIn } from "@/lib/cycle";
import { TIME_ZONE } from "@/lib/settings";
import {
  createTransaction,
  deleteTransaction as removeTransaction,
  InvalidReferenceError,
  updateTransaction,
} from "@/lib/data/transactions";
import { isUuid } from "@/lib/supabase";
import type { TransactionInput } from "@/types/transaction";

/** Error message per form field name; `form` is for errors not tied to a field. */
export type FormState = { errors: Record<string, string> };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The message per id field, for the form check and the database's answer. */
const PICK = {
  walletId: "Pick a wallet.",
  fromWalletId: "Pick a wallet.",
  toWalletId: "Pick a wallet.",
  categoryId: "Pick a category.",
};

/**
 * Creates (`id` = null) or updates a transaction. Returns no errors on
 * success; the panel then slides out and navigates back to the list itself.
 */
export async function saveTransaction(
  id: string | null,
  formData: FormData,
): Promise<FormState> {
  const result = parseForm(formData);
  if ("errors" in result) return result;

  try {
    if (id) {
      const updated = await updateTransaction(id, result.input);
      if (!updated) {
        return { errors: { form: "This transaction no longer exists." } };
      }
    } else {
      await createTransaction(result.input);
    }
  } catch (error) {
    // A wallet or category that isn't the user's (e.g. deleted meanwhile).
    if (error instanceof InvalidReferenceError) {
      return { errors: { [error.field]: PICK[error.field] } };
    }
    throw error;
  }

  revalidatePath("/", "layout");
  return { errors: {} };
}

/**
 * Saves a new transaction from the quick-add bar, dated now. The date and
 * time come from the server in the app's time zone, like the panel's prefill.
 */
export async function quickAddTransaction(
  formData: FormData,
): Promise<FormState> {
  formData.set("date", todayIn(TIME_ZONE));
  formData.set("time", timeIn(TIME_ZONE));
  return saveTransaction(null, formData);
}

export async function deleteTransaction(id: string, returnTo: string) {
  await removeTransaction(id);
  revalidatePath("/", "layout");
  redirect(safeReturn(returnTo), RedirectType.replace);
}

/** Only ever redirect back into the Transactions page, never to another site. */
function safeReturn(path: string) {
  return path.startsWith("/transactions") ? path : "/transactions";
}

/**
 * Reads and checks the submitted form: the input to save, or an error per
 * field. No database reads: whether the wallets and category are the user's
 * (and the category of this type) is checked by the database on save.
 */
function parseForm(
  formData: FormData,
): { input: TransactionInput } | FormState {
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const type = text("type");
  if (type !== "income" && type !== "expense" && type !== "transfer") {
    return { errors: { type: "Pick a type." } };
  }

  const errors: Record<string, string> = {};
  const base = {
    name: text("name"),
    amount: Number(text("amount")),
    date: text("date"),
    time: text("time"),
    note: text("note") || undefined,
  };
  if (!base.name) errors.name = "Name is required.";
  if (!Number.isInteger(base.amount) || base.amount <= 0) {
    errors.amount = "Enter a whole amount above 0.";
  }
  if (!isISODate(base.date)) errors.date = "Pick a valid date.";
  if (!TIME.test(base.time)) errors.time = "Pick a valid time.";


  if (type === "transfer") {
    const fromWalletId = text("fromWalletId");
    const toWalletId = text("toWalletId");
    // Only the format here; anything that isn't a uuid would make the
    // database error instead of answering "not yours".
    if (!isUuid(fromWalletId)) errors.fromWalletId = PICK.fromWalletId;
    if (!isUuid(toWalletId)) errors.toWalletId = PICK.toWalletId;
    else if (toWalletId === fromWalletId) {
      errors.toWalletId = "Pick a different wallet.";
    }
    if (Object.keys(errors).length > 0) return { errors };
    return { input: { ...base, type, fromWalletId, toWalletId } };
  }

  const walletId = text("walletId");
  const categoryId = text("categoryId");
  if (!isUuid(walletId)) errors.walletId = PICK.walletId;
  if (!isUuid(categoryId)) errors.categoryId = PICK.categoryId;
  if (Object.keys(errors).length > 0) return { errors };

  return { input: { ...base, type, walletId, categoryId } };
}
