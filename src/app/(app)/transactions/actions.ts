"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { isISODate, timeIn, todayIn } from "@/lib/cycle";
import { TIME_ZONE } from "@/lib/settings";
import {
  createTransaction,
  deleteTransaction as removeTransaction,
  updateTransaction,
} from "@/lib/data/transactions";
import { listWallets } from "@/lib/data/wallets";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type ExpenseCategory,
  type IncomeCategory,
  type TransactionInput,
} from "@/types/transaction";

/** Error message per form field name; `form` is for errors not tied to a field. */
export type FormState = { errors: Record<string, string> };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Creates (`id` = null) or updates a transaction. Returns no errors on
 * success; the panel then slides out and navigates back to the list itself.
 */
export async function saveTransaction(
  id: string | null,
  formData: FormData,
): Promise<FormState> {
  // TODO: check the logged-in user here once auth exists.
  const result = await parseForm(formData);
  if ("errors" in result) return result;

  if (id) {
    const updated = await updateTransaction(id, result.input);
    if (!updated) {
      return { errors: { form: "This transaction no longer exists." } };
    }
  } else {
    await createTransaction(result.input);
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
  // TODO: check the logged-in user here once auth exists.
  await removeTransaction(id);
  revalidatePath("/", "layout");
  redirect(safeReturn(returnTo), RedirectType.replace);
}

/** Only ever redirect back into the Transactions page, never to another site. */
function safeReturn(path: string) {
  return path.startsWith("/transactions") ? path : "/transactions";
}

/** Reads and checks the submitted form: the input to save, or an error per field. */
async function parseForm(
  formData: FormData,
): Promise<{ input: TransactionInput } | FormState> {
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

  const walletIds = new Set((await listWallets()).map((w) => w.id));

  if (type === "transfer") {
    const fromWalletId = text("fromWalletId");
    const toWalletId = text("toWalletId");
    if (!walletIds.has(fromWalletId)) errors.fromWalletId = "Pick a wallet.";
    if (!walletIds.has(toWalletId)) errors.toWalletId = "Pick a wallet.";
    else if (toWalletId === fromWalletId) {
      errors.toWalletId = "Pick a different wallet.";
    }
    if (Object.keys(errors).length > 0) return { errors };
    return { input: { ...base, type, fromWalletId, toWalletId } };
  }

  const walletId = text("walletId");
  const category = text("category");
  const categories: readonly string[] =
    type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!walletIds.has(walletId)) errors.walletId = "Pick a wallet.";
  if (!categories.includes(category)) errors.category = "Pick a category.";
  if (Object.keys(errors).length > 0) return { errors };

  return {
    input:
      type === "income"
        ? { ...base, type, walletId, category: category as IncomeCategory }
        : { ...base, type, walletId, category: category as ExpenseCategory },
  };
}