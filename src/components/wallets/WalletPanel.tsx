"use client";

import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { AmountInput } from "@/components/ui/AmountInput";
import { Field, INPUT_CLASS } from "@/components/ui/Field";
import { IconColorPicker } from "@/components/ui/IconColorPicker";
import { SidePanel, type PanelControls } from "@/components/ui/SidePanel";
import { formatRupiah } from "@/lib/formats";
import { deleteWallet, saveWallet } from "@/app/(app)/wallets/actions";
import type { FormState } from "@/app/(app)/transactions/actions";
import type { WalletSummary } from "@/types/wallet";

type Props = {
  /** The wallet being edited; leave out to create a new one. */
  wallet?: WalletSummary;
  /** The page to go back to when the panel closes. */
  returnTo: string;
};

/**
 * Opens the panel from the URL, read in the browser: `?edit=<id>` edits that
 * wallet, `?new=1` adds one. Reading the URL here (not on the server) is what
 * lets `PanelLink` open the panel without a round trip. The page has every
 * wallet, so the one being edited is always in `wallets`.
 */
export function WalletPanelFromUrl({
  wallets,
  returnTo,
}: {
  wallets: WalletSummary[];
  returnTo: string;
}) {
  const searchParams = useSearchParams();
  const editing = wallets.find((w) => w.id === searchParams.get("edit"));
  if (!editing && !searchParams.has("new")) return null;
  return (
    <WalletPanel
      // A new key starts the form fresh when switching wallets.
      key={editing?.id ?? "new"}
      wallet={editing}
      returnTo={returnTo}
    />
  );
}

/** Side panel to add or edit a wallet (name, opening balance, look), or delete it. */
export function WalletPanel({ wallet: w, returnTo }: Props) {
  // One transition for both save and delete: either one disables the buttons.
  const [pending, startPending] = useTransition();
  const [errors, setErrors] = useState<FormState["errors"]>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Only a wallet no transaction has used may be deleted (the server checks
  // again); the last wallet is refused by the server.
  const canDelete = w !== undefined && w.transactionCount === 0;

  function onSubmit(
    e: React.FormEvent<HTMLFormElement>,
    close: PanelControls["close"],
  ) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startPending(async () => {
      const result = await saveWallet(w?.id ?? null, formData);
      if (Object.keys(result.errors).length > 0) setErrors(result.errors);
      else close();
    });
  }

  /**
   * First tap asks for confirmation; the second deletes and, only if that
   * worked, slides out. (A transaction's delete can't fail, so it slides out
   * first; this one can, so it asks the server first.)
   */
  function onDelete(close: PanelControls["close"]) {
    if (!w) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    startPending(async () => {
      const result = await deleteWallet(w.id);
      if (Object.keys(result.errors).length > 0) setErrors(result.errors);
      else close();
    });
  }

  return (
    <SidePanel
      title={w ? "Edit wallet" : "New wallet"}
      returnTo={returnTo}
    >
      {({ close, closing }) => (
        <form
          onSubmit={(e) => onSubmit(e, close)}
          className="flex flex-1 flex-col gap-4"
        >
          {w && (
            <p className="text-sm text-muted">
              Current balance{" "}
              <strong className="tabular-nums text-fg">
                {formatRupiah(w.balance)}
              </strong>
            </p>
          )}

          <Field
            label="Name"
            error={errors.name}
          >
            <input
              name="name"
              required
              maxLength={40}
              defaultValue={w?.name}
              placeholder="e.g. BCA, GoPay, Cash"
              className={INPUT_CLASS}
            />
          </Field>

          <Field
            label="Opening balance (Rp)"
            error={errors.openingBalance}
            hint="What was in this wallet before your first recorded transaction."
          >
            <AmountInput
              name="openingBalance"
              // Negative: e.g. a credit card that starts in debt.
              allowNegative
              defaultValue={w?.openingBalance ?? 0}
            />
          </Field>

          <IconColorPicker
            defaultIcon={w?.icon ?? "wallet"}
            defaultColor={w?.color ?? "gray"}
            errors={errors}
          />

          {errors.form && (
            <p
              role="alert"
              className="text-xs text-danger-strong"
            >
              {errors.form}
            </p>
          )}

          <div className="mt-auto flex items-center gap-2 pt-2">
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(close)}
                disabled={pending || closing}
                className="focus-ring h-12 rounded-full px-4 text-sm font-semibold text-danger-strong transition-colors hover:bg-danger-subtle disabled:opacity-50 cursor-pointer"
              >
                {confirmDelete ? "Tap again to delete" : "Delete"}
              </button>
            )}
            {w && !canDelete && (
              // Why there's no Delete button, instead of one that would fail.
              <span className="text-xs text-muted">
                Used by {w.transactionCount}{" "}
                {w.transactionCount === 1 ? "transaction" : "transactions"}, so
                it can&apos;t be deleted.
              </span>
            )}
            <button
              type="submit"
              disabled={pending || closing}
              className="focus-ring ml-auto h-12 shrink-0 rounded-full bg-accent px-6 text-sm font-semibold text-black transition-colors hover:bg-accent-hover disabled:opacity-50 disabled:hover:bg-accent cursor-pointer"
            >
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}
    </SidePanel>
  );
}
