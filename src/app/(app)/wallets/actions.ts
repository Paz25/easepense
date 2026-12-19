"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/(app)/transactions/actions";
import { isWalletUsed } from "@/lib/data/transactions";
import {
  createWallet,
  deleteWallet as removeWallet,
  listWallets,
  updateWallet,
} from "@/lib/data/wallets";

/**
 * Creates (`id` = null) or updates a wallet. Returns no errors on success;
 * the panel then slides out and navigates back to the list itself.
 */
export async function saveWallet(
  id: string | null,
  formData: FormData,
): Promise<FormState> {
  // TODO: check the logged-in user here once auth exists.
  const name = String(formData.get("name") ?? "").trim();
  const opening = String(formData.get("openingBalance") ?? "").trim();
  // An empty field means the wallet started at zero.
  const openingBalance = opening === "" ? 0 : Number(opening);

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
  if (Object.keys(errors).length > 0) return { errors };

  if (id) {
    const updated = await updateWallet(id, { name, openingBalance });
    if (!updated) return { errors: { form: "This wallet no longer exists." } };
  } else {
    await createWallet({ name, openingBalance });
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
  // TODO: check the logged-in user here once auth exists.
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
