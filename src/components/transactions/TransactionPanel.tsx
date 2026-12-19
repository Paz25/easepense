"use client";

import {
  startTransition,
  useEffect,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/cn";
import {
  deleteTransaction,
  saveTransaction,
  type FormState,
} from "@/app/(app)/transactions/actions";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Transaction,
  type TransactionType,
} from "@/types/transaction";
import type { ISODate } from "@/types/cycle";
import type { Wallet } from "@/types/wallet";

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
];

/** What happens after the slide-out: go back to the list, or delete first. */
type Closing = "navigate" | "delete";

/** A subscribe function for a value that never changes (see `isClient`). */
const subscribeNever = () => () => {};

const CONTROL =
  "h-12 w-full rounded-full bg-subtle px-4 text-sm outline-none transition-colors hover:bg-subtle-hover focus-visible:ring-2 focus-visible:ring-fg/20";

type Props = {
  /** The transaction being edited; leave out to create a new one. */
  transaction?: Transaction;
  wallets: Wallet[];
  /** Today's date and the current time, used to prefill a new transaction. */
  now: { date: ISODate; time: string };
  /** The list URL to go back to when the panel closes. */
  returnTo: string;
};

export function TransactionPanel({
  transaction: t,
  wallets,
  now,
  returnTo,
}: Props) {
  const router = useRouter();
  const [type, setType] = useState<TransactionType>(t?.type ?? "expense");
  const [saving, startSave] = useTransition();
  const [errors, setErrors] = useState<FormState["errors"]>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Set when the panel starts closing; says what to do once it has slid out.
  const [closing, setClosing] = useState<Closing | null>(null);
  // true in the browser, false while rendering on the server (no `document`).
  const isClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // defaultPrevented: an open dropdown already used this Escape to close.
      // `??` keeps a close already in progress (e.g. a delete) unchanged.
      if (e.key === "Escape" && !e.defaultPrevented) {
        setClosing((current) => current ?? "navigate");
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Submitting through onSubmit (not `<form action>`) keeps what the user
  // typed when the server sends back validation errors: React resets a form
  // after every `action` submission.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startSave(async () => {
      const result = await saveTransaction(t?.id ?? null, formData);
      if (Object.keys(result.errors).length > 0) setErrors(result.errors);
      else setClosing("navigate");
    });
  }

  function onDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setClosing("delete");
  }

  /** Runs when the panel's slide-out finishes: leave, or delete then leave. */
  function onAnimationEnd(e: React.AnimationEvent<HTMLElement>) {
    if (e.target !== e.currentTarget || !closing) return;
    if (closing === "delete" && t) {
      // The action redirects back to the list itself.
      startTransition(() => deleteTransaction(t.id, returnTo));
    } else {
      router.replace(returnTo, { scroll: false });
    }
  }

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const walletOptions = wallets.map((w) => ({ value: w.id, label: w.name }));

  if (!isClient) return null;

  // Rendered into <body>, not in place: the main panel's `scroll-fade` mask
  // would otherwise clip this full-screen overlay to the main card.
  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-30 flex justify-end p-4 sm:p-6",
        closing && "pointer-events-none",
      )}
    >
      {/* Backdrop: clicking outside the panel closes it. */}
      <div
        aria-hidden="true"
        onClick={() => setClosing("navigate")}
        className={cn(
          "absolute inset-0 bg-black/50",
          closing
            ? "animate-fade-out motion-reduce:[animation-duration:1ms]"
            : "animate-fade-in motion-reduce:animate-none",
        )}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-panel-title"
        onAnimationEnd={onAnimationEnd}
        className={cn(
          "relative flex h-full w-full max-w-xl flex-col gap-6 overflow-y-auto rounded-panel bg-panel px-5 py-6 shadow-xl ring-1 ring-black/5 sm:px-8 sm:py-7 dark:ring-white/10",
          // With reduced motion the exit still runs, at 1ms, so that
          // onAnimationEnd fires and the close completes.
          closing
            ? "animate-slide-out-right motion-reduce:[animation-duration:1ms]"
            : "animate-slide-in-right motion-reduce:animate-none",
        )}
      >
        <header className="flex items-center justify-between gap-4">
          <h2
            id="transaction-panel-title"
            className="text-xl font-bold"
          >
            {t ? "Edit transaction" : "New transaction"}
          </h2>
          <button
            type="button"
            onClick={() => setClosing("navigate")}
            aria-label="Close"
            className="flex size-9 items-center justify-center rounded-full transition-colors hover:bg-subtle cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        <form
          onSubmit={onSubmit}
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
              defaultValue={t?.name}
              placeholder="e.g. Kopi pagi"
              className={CONTROL}
            />
          </Field>

          <Field
            label="Amount (Rp)"
            error={errors.amount}
          >
            <input
              name="amount"
              type="number"
              inputMode="numeric"
              required
              min={1}
              step={1}
              defaultValue={t?.amount}
              className={`${CONTROL} tabular-nums`}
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
                  options={walletOptions}
                  defaultValue={
                    t && t.type !== "transfer" ? t.walletId : wallets[0]?.id
                  }
                />
              </Field>
              <Field
                label="Category"
                error={errors.category}
              >
                {/* `key` resets the choice when switching income ↔ expense. */}
                <Select
                  className="h-12 w-full"
                  key={type}
                  name="category"
                  aria-label="Category"
                  placeholder="Choose a category"
                  options={categories.map((c) => ({
                    value: c,
                    label: c,
                    icon: (
                      <CategoryIcon
                        category={c}
                        small
                      />
                    ),
                  }))}
                  defaultValue={t?.type === type ? t.category : ""}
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
                className={CONTROL}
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
                className={CONTROL}
              />
            </Field>
          </div>

          <Field label="Note (optional)">
            <textarea
              name="note"
              rows={3}
              maxLength={500}
              defaultValue={t?.note}
              className="w-full resize-none rounded-3xl bg-subtle p-4 text-sm outline-none transition-colors hover:bg-subtle-hover focus-visible:ring-2 focus-visible:ring-fg/20"
            />
          </Field>

          {/* Placeholder for the receipt scan (OCR) feature: not wired up yet. */}
          <button
            type="button"
            aria-disabled="true"
            className="flex items-center gap-3 rounded-3xl bg-subtle p-4 text-left cursor-not-allowed"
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
              className="text-xs text-orange-strong"
            >
              {errors.form}
            </p>
          )}

          <div className="mt-auto flex items-center gap-2 pt-2">
            {t && (
              <button
                type="button"
                onClick={onDelete}
                disabled={saving || closing !== null}
                className="h-12 rounded-full px-4 text-sm font-semibold text-orange-strong transition-colors hover:bg-orange-subtle disabled:opacity-50 cursor-pointer"
              >
                {confirmDelete ? "Tap again to delete" : "Delete"}
              </button>
            )}
            <button
              type="submit"
              disabled={saving || closing !== null}
              className="ml-auto h-12 rounded-full bg-fg px-6 text-sm font-semibold text-panel transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </aside>
    </div>,
    document.body,
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {error && <span className="text-xs text-orange-strong">{error}</span>}
    </label>
  );
}
