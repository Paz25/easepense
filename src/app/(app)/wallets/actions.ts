"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/(app)/transactions/actions";
import {
  createCategory,
  deleteCategory as removeCategory,
  listCategories,
  listCategorySummaries,
  updateCategory,
} from "@/lib/data/categories";
import { isWalletUsed } from "@/lib/data/transactions";
import {
  createWallet,
  deleteWallet as removeWallet,
  listWallets,
  updateWallet,
} from "@/lib/data/wallets";
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  CATEGORY_TYPES,
  EXPENSE_GROUPS,
} from "@/types/category";

/**
 * Creates (`id` = null) or updates a wallet. Returns no errors on success;
 * the panel then slides out and navigates back to the list itself.
 */
export async function saveWallet(
  id: string | null,
  formData: FormData,
): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const opening = String(formData.get("openingBalance") ?? "").trim();
  // An empty field means the wallet started at zero.
  const openingBalance = opening === "" ? 0 : Number(opening);
  // `find` turns the submitted text into the typed key, or undefined.
  const icon = CATEGORY_ICONS.find((i) => i === formData.get("icon"));
  const color = CATEGORY_COLORS.find((c) => c === formData.get("color"));

  const errors: Record<string, string> = {};
  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 40) {
    errors.name = "Keep it under 40 characters.";
  } else if (
    // Quick add finds a wallet by the name typed at the end, so two wallets
    // with the same name (in any case) would be ambiguous.
    (await listWallets()).some(
      (w) => w.id !== id && w.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    errors.name = "You already have a wallet with this name.";
  }
  // Negative is allowed, e.g. a credit card that starts in debt.
  if (!Number.isInteger(openingBalance)) {
    errors.openingBalance = "Enter a whole amount.";
  }
  if (!icon) errors.icon = "Pick an icon.";
  if (!color) errors.color = "Pick a colour.";
  if (Object.keys(errors).length > 0 || !icon || !color) return { errors };

  const input = { name, openingBalance, icon, color };
  if (id) {
    const updated = await updateWallet(id, input);
    if (!updated) return { errors: { form: "This wallet no longer exists." } };
  } else {
    await createWallet(input);
  }

  // Wallet names show on the transactions page too (rows, filter, quick add).
  revalidatePath("/", "layout");
  return { errors: {} };
}

/**
 * Deletes an unused wallet. Returns an error instead of deleting when it is
 * the last wallet or has transactions; the panel only slides out on success.
 */
export async function deleteWallet(id: string): Promise<FormState> {
  if ((await listWallets()).length <= 1) {
    // Recording a transaction needs at least one wallet.
    return { errors: { form: "Keep at least one wallet." } };
  }
  if (await isWalletUsed(id)) {
    return {
      errors: { form: "This wallet has transactions, so it can't be deleted." },
    };
  }
  await removeWallet(id);
  revalidatePath("/", "layout");
  return { errors: {} };
}

/**
 * Creates (`id` = null, type from the form) or updates a category (its type
 * never changes). Returns no errors on success; the panel then slides out.
 */
export async function saveCategory(
  id: string | null,
  formData: FormData,
): Promise<FormState> {
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const categories = await listCategories();

  const existing = id ? categories.find((c) => c.id === id) : undefined;
  if (id && !existing) {
    return { errors: { form: "This category no longer exists." } };
  }
  const type = existing?.type ?? CATEGORY_TYPES.find((t) => t === text("type"));
  if (!type) return { errors: { form: "Pick a type." } };

  const name = text("name");
  // `find` turns the submitted text into the typed key, or undefined.
  const icon = CATEGORY_ICONS.find((i) => i === text("icon"));
  const color = CATEGORY_COLORS.find((c) => c === text("color"));
  const group =
    type === "expense"
      ? EXPENSE_GROUPS.find((g) => g === text("group"))
      : undefined;

  const errors: Record<string, string> = {};
  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 40) {
    errors.name = "Keep it under 40 characters.";
  } else if (
    // Same rule as the database: unique per type, in any case.
    categories.some(
      (c) =>
        c.id !== id &&
        c.type === type &&
        c.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    errors.name = `You already have an ${type} category with this name.`;
  }
  if (!icon) errors.icon = "Pick an icon.";
  if (!color) errors.color = "Pick a colour.";
  if (type === "expense" && !group) errors.group = "Pick a group.";
  if (Object.keys(errors).length > 0 || !icon || !color) return { errors };

  const fields = { name, icon, color, group };
  if (existing) {
    const updated = await updateCategory(existing.id, fields);
    if (!updated) return { errors: { form: "This category no longer exists." } };
  } else {
    await createCategory({ ...fields, type });
  }

  // Names and looks show on the transactions page and the dashboard too.
  revalidatePath("/", "layout");
  return { errors: {} };
}

/**
 * Deletes an unused category. Returns an error instead when transactions use
 * it or it is the last of its type; the panel only slides out on success.
 */
export async function deleteCategory(id: string): Promise<FormState> {
  const categories = await listCategorySummaries();
  const category = categories.find((c) => c.id === id);
  // Already gone (e.g. deleted in another tab): nothing left to do.
  if (!category) return { errors: {} };
  if (category.used) {
    return {
      errors: {
        form: "This category has transactions, so it can't be deleted.",
      },
    };
  }
  if (categories.filter((c) => c.type === category.type).length <= 1) {
    // Recording an income or expense needs at least one category of its type.
    return { errors: { form: `Keep at least one ${category.type} category.` } };
  }
  await removeCategory(id);
  revalidatePath("/", "layout");
  return { errors: {} };
}
