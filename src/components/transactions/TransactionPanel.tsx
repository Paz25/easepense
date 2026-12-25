"use client";

import { startTransition, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { ImagePlus } from "lucide-react";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { AmountInput } from "@/components/ui/AmountInput";
import { Field, INPUT_CLASS } from "@/components/ui/Field";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { SidePanel, type PanelControls } from "@/components/ui/SidePanel";
import {
  deleteTransaction,
  saveTransaction,
  type FormState,
} from "@/app/(app)/transactions/actions";
import type { Category } from "@/types/category";
import type { Transaction, TransactionType } from "@/types/transaction";
import type { ISODate } from "@/types/cycle";
import type { Wallet } from "@/types/wallet";

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
];

type Props = {
  /** The transaction being edited; leave out to create a new one. */
  transaction?: Transaction;
  wallets: Wallet[];
  /** Every category, both types; the form shows those of the chosen type. */
  categories: Category[];
  /** Today's date and the current time, used to prefill a new transaction. */
  now: { date: ISODate; time: string };
  /** The list URL to go back to when the panel closes. */
  returnTo: string;
};

type FromUrlProps = Omit<Props, "transaction"> & {
  /** The list on screen: where `?edit=<id>` is looked up first. */
  transactions: Transaction[];
  /**
   * The server's lookup of `?edit=<id>` on a direct visit, for a transaction
   * that isn't in the filtered list (e.g. a link from another period).
   */
  linked?: Transaction;
};

/**
 * Opens the panel from the URL, read in the browser: `?edit=<id>` edits that
 * transaction, `?new=1` starts a new one. Reading the URL here (not on the
 * server) is what lets `PanelLink` open the panel without a round trip.
 */
export function TransactionPanelFromUrl({
  transactions,
  linked,
  ...props
}: FromUrlProps) {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const editing = editId
    ? (transactions.find((t) => t.id === editId) ??
      (linked?.id === editId ? linked : undefined))
    : undefined;
  if (!editing && !searchParams.has("new")) return null;
  return (
    <TransactionPanel
      // A new key starts the form fresh when switching transactions.
      key={editing?.id ?? "new"}
      transaction={editing}
      {...props}
    />
  );
}

export function TransactionPanel({
  transaction: t,
  wallets,
  categories: allCategories,
  now,
  returnTo,
}: Props) {
  const [type, setType] = useState<TransactionType>(t?.type ?? "expense");
  const [saving, startSave] = useTransition();
  const [errors, setErrors] = useState<FormState["errors"]>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Submitting through onSubmit (not `<form action>`) keeps what the user
  // typed when the server sends back validation errors: React resets a form
  // after every `action` submission.
  function onSubmit(
    e: React.FormEvent<HTMLFormElement>,
    close: PanelControls["close"],
  ) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startSave(async () => {
      const result = await saveTransaction(t?.id ?? null, formData);
      if (Object.keys(result.errors).length > 0) setErrors(result.errors);
      else close();
    });
  }

  /** First tap asks for confirmation; the second slides out, then deletes. */
  function onDelete(close: PanelControls["close"]) {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    // The action redirects back to the list itself once the panel is gone.
    if (t)
      close(() => startTransition(() => deleteTransaction(t.id, returnTo)));
  }

  const categories = allCategories.filter((c) => c.type === type);
  const walletOptions = wallets.map((w) => ({ value: w.id, label: w.name }));

  return (
    <SidePanel
      title={t ? "Edit transaction" : "New transaction"}
      returnTo={returnTo}
    >
      {({ close, closing }) => (
        <form
          onSubmit={(e) => onSubmit(e, close)}
          className="flex flex-1 flex-col gap-4"
        >
          <input
            type="hidden"
            name="type"
            value={type}
          />
          <SegmentedControl
            label="Transaction type"
            options={TYPE_OPTIONS}
            value={type}
            onChange={setType}
          />

          <Field
            label="Name"
            error={errors.name}
          >
            <input
              name="name"
              required
              maxLength={80}
              // A new transaction starts at its name (Ctrl+Alt+T, "Add details").
              autoFocus={!t}
              defaultValue={t?.name}
              placeholder="e.g. Kopi pagi"
              className={INPUT_CLASS}
            />
          </Field>

          <Field
            label="Amount (Rp)"
            error={errors.amount}
          >
            <AmountInput
              name="amount"
              required
              defaultValue={t?.amount}
            />
          </Field>

          {type === "transfer" ? (
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="From"
                error={errors.fromWalletId}
              >
                <Select
                  className="h-12 w-full"
                  name="fromWalletId"
                  aria-label="From"
                  searchable
                  options={walletOptions}
                  defaultValue={
                    t?.type === "transfer" ? t.fromWalletId : wallets[0]?.id
                  }
                />
              </Field>
              <Field
                label="To"
                error={errors.toWalletId}
              >
                <Select
                  className="h-12 w-full"
                  name="toWalletId"
                  aria-label="To"
                  searchable
                  options={walletOptions}
                  defaultValue={
                    t?.type === "transfer" ? t.toWalletId : wallets[1]?.id
                  }
                />
              </Field>
            </div>
          ) : (
            <>
              <Field
                label="Wallet"
                error={errors.walletId}
              >
                <Select
                  className="h-12 w-full"
                  name="walletId"
                  aria-label="Wallet"
                  searchable
                  options={walletOptions}
                  defaultValue={
                    t && t.type !== "transfer" ? t.walletId : wallets[0]?.id
                  }
                />
              </Field>
              <Field
                label="Category"
                error={errors.categoryId}
              >
                {/* `key` resets the choice when switching income ↔ expense. */}
                <Select
                  className="h-12 w-full"
                  key={type}
                  name="categoryId"
                  aria-label="Category"
                  searchable
                  placeholder="Choose a category"
                  options={categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                    icon: (
                      <CategoryIcon
                        category={c}
                        small
                      />
                    ),
                  }))}
                  defaultValue={
                    t && t.type === type ? t.categoryId : ""
                  }
                />
              </Field>
            </>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Field
              label="Date"
              error={errors.date}
            >
              <input
                name="date"
                type="date"
                required
                defaultValue={t?.date ?? now.date}
                className={INPUT_CLASS}
              />
            </Field>
            <Field
              label="Time"
              error={errors.time}
            >
              <input
                name="time"
                type="time"
                required
                defaultValue={t?.time ?? now.time}
                className={INPUT_CLASS}
              />
            </Field>
          </div>

          <Field label="Note (optional)">
            <textarea
              name="note"
              rows={3}
              maxLength={500}
              defaultValue={t?.note}
              className="w-full resize-none rounded-3xl bg-subtle p-4 text-sm transition-colors hover:bg-subtle-hover focus-ring"
            />
          </Field>

          {/* Placeholder for the receipt scan (OCR) feature: not wired up yet. */}
          <button
            type="button"
            aria-disabled="true"
            className="focus-ring flex items-center gap-3 rounded-3xl bg-subtle p-4 text-left cursor-not-allowed"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-panel">
              <ImagePlus size={18} />
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Attach receipt</span>
              <span className="text-xs text-muted">Coming soon</span>
            </span>
          </button>

          {errors.form && (
            <p
              role="alert"
              className="text-xs text-danger-strong"
            >
              {errors.form}
            </p>
          )}

          <div className="mt-auto flex items-center gap-2 pt-2">
            {t && (
              <button
                type="button"
                onClick={() => onDelete(close)}
                disabled={saving || closing}
                className="focus-ring h-12 rounded-full px-4 text-sm font-semibold text-danger-strong transition-colors hover:bg-danger-subtle disabled:opacity-50 cursor-pointer"
              >
                {confirmDelete ? "Tap again to delete" : "Delete"}
              </button>
            )}
            <button
              type="submit"
              disabled={saving || closing}
              className="focus-ring ml-auto h-12 rounded-full bg-accent px-6 text-sm font-semibold text-black transition-colors hover:bg-accent-hover disabled:opacity-50 disabled:hover:bg-accent cursor-pointer"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}
    </SidePanel>
  );
}
