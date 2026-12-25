"use client";

import { startTransition, useState } from "react";
import Link from "next/link";
import { Camera, Plus } from "lucide-react";
import { quickAddTransaction } from "@/app/(app)/transactions/actions";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { Select, type SelectOption } from "@/components/ui/Select";
import { timeIn, todayIn } from "@/lib/cycle";
import { parseQuickAdd } from "@/lib/quickAdd";
import { TIME_ZONE } from "@/lib/settings";
import type { Category } from "@/types/category";
import type { Transaction, TransactionType } from "@/types/transaction";
import type { Wallet } from "@/types/wallet";

const TYPE_OPTIONS: SelectOption[] = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
];

type Props = {
  wallets: Wallet[];
  /** Every category, both types; the dropdown shows those of the chosen type. */
  categories: Category[];
  /** Opens the side panel for a detailed new transaction. */
  detailsHref: string;
  /**
   * Shows the entry in the list right away, before the server has saved it.
   * Called inside a transition (useOptimistic needs one).
   */
  showPending: (t: Transaction) => void;
};

/**
 * Floating bar at the bottom of the main panel: type "<amount> <name>
 * <wallet>" (a transfer: "<amount> <name> <source> <target>") and press Enter
 * to save it, dated now, with the chosen type and category. Both stay chosen
 * for the next entry. The input clears at once and the row shows as pending,
 * so the next entry can be typed while this one saves.
 */
export function QuickAdd({
  wallets,
  categories,
  detailsHref,
  showPending,
}: Props) {
  const [type, setType] = useState<TransactionType>("expense");
  /** Categories of a type, in the user's order. */
  const ofType = (t: TransactionType) => categories.filter((c) => c.type === t);
  // The chosen category's id; "" when the user has none of this type (the
  // server then answers "Pick a category.").
  const [category, setCategory] = useState(ofType("expense")[0]?.id ?? "");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isTransfer = type === "transfer";

  function changeType(next: string) {
    const t = next as TransactionType; // TYPE_OPTIONS only offers these
    setType(t);
    if (t !== "transfer") setCategory(ofType(t)[0]?.id ?? "");
    setError(null);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = parseQuickAdd(text, wallets, isTransfer ? 2 : 1);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }

    // Same field names as the side panel's form, so the server checks both
    // the same way (e.g. a transfer's two wallets must differ).
    const formData = new FormData();
    formData.set("type", type);
    formData.set("amount", String(parsed.amount));
    formData.set("name", parsed.name);
    if (isTransfer) {
      formData.set("fromWalletId", parsed.walletIds[0]);
      formData.set("toWalletId", parsed.walletIds[1]);
    } else {
      formData.set("walletId", parsed.walletIds[0]);
      formData.set("categoryId", category);
    }

    // The row as the list will show it until the real one arrives. Date and
    // time are worked out like the server does (app time zone), so the row
    // doesn't jump when replaced. The id only needs to be unique on screen.
    const base = {
      id: `pending-${crypto.randomUUID()}`,
      date: todayIn(TIME_ZONE),
      time: timeIn(TIME_ZONE),
      name: parsed.name,
      amount: parsed.amount,
      createdAt: new Date().toISOString(),
    };
    const chosen = categories.find((c) => c.id === category);
    const row: Transaction | undefined = isTransfer
      ? {
          ...base,
          type,
          fromWalletId: parsed.walletIds[0],
          toWalletId: parsed.walletIds[1],
        }
      : // No category of this type: nothing to show; the server answers
        // "Pick a category." below.
        chosen && {
          ...base,
          type,
          walletId: parsed.walletIds[0],
          categoryId: chosen.id,
          category: chosen,
        };

    // Clear right away, so the next entry can be typed during the save.
    const entry = text;
    setText("");
    setError(null);

    /** Shows why it failed and gives the entry back, unless a new one is being typed. */
    function fail(message: string) {
      setError(message);
      setText((current) => (current === "" ? entry : current));
    }

    // The pending row lasts as long as this transition: until the action
    // and the page refresh it triggers have finished, or it fails.
    startTransition(async () => {
      if (row) showPending(row);
      try {
        const result = await quickAddTransaction(formData);
        const messages = Object.values(result.errors);
        if (messages.length > 0) fail(messages[0]);
      } catch {
        fail("Couldn't save. Check your connection and try again.");
      }
    });
  }

  return (
    // Pinned to the main panel (`relative` in the app layout), just above its
    // bottom padding so the scroll-fade mask doesn't fade it. From `sm`,
    // `w-fit` + `mx-auto` between the insets shrinks it to its content (the
    // input row while stacked) and centres it; on phones it spans the panel.
    <form
      onSubmit={onSubmit}
      className="absolute inset-x-5 bottom-6 z-10 mx-auto flex flex-col gap-2 rounded-3xl bg-panel p-2 shadow-xl ring-1 ring-black/5 sm:inset-x-8 sm:bottom-7 sm:w-fit dark:ring-white/10"
    >
      {error && (
        <p
          role="alert"
          className="px-4 pt-1 text-xs text-danger-strong"
        >
          {error}
        </p>
      )}

      {/* Phones and tablets: compact dropdowns on top, input + buttons below.
          From `xl`: everything in one row (it needs ~900px, more than the
          main panel has on a tablet next to the sidebar). */}
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        <div className="flex items-center gap-2">
          <Select
            aria-label="Type"
            placement="top"
            options={TYPE_OPTIONS}
            defaultValue={type}
            onChange={changeType}
            className="h-9 font-semibold xl:h-12"
          />
          {/* `key` resets the choice when the type (and so the list) changes. */}
          {type !== "transfer" && (
            <Select
              key={type}
              aria-label="Category"
              placement="top"
              options={ofType(type).map((c) => ({
                value: c.id,
                label: c.name,
                icon: (
                  <CategoryIcon
                    category={c}
                    small
                  />
                ),
              }))}
              defaultValue={category}
              onChange={setCategory}
              // Stacked (below `xl`): fills the row, long names truncate.
              className="h-9 min-w-0 flex-1 font-semibold xl:h-12 xl:flex-none"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            aria-label={
              isTransfer
                ? "Quick add: amount, name, source wallet, target wallet"
                : "Quick add: amount, name, wallet"
            }
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            autoComplete="off"
            enterKeyHint="done"
            // Short enough for a phone; the format is in the aria-label and
            // the error messages.
            placeholder={
              isTransfer
                ? `e.g. 500000 Top up ${wallets[0]?.name ?? ""} to ${wallets[1]?.name ?? ""}`
                : `e.g. 35000 Kopi ${wallets[0]?.name ?? ""}`
            }
            className="h-12 min-w-0 flex-1 rounded-full bg-subtle px-4 text-sm transition-colors hover:bg-subtle-hover focus-ring sm:w-96 sm:flex-none"
          />
          {/* Placeholder for the receipt scan (OCR) feature: not wired up yet. */}
          <button
            type="button"
            aria-disabled="true"
            aria-label="Scan receipt (coming soon)"
            title="Scan receipt (coming soon)"
            className="focus-ring flex size-12 shrink-0 cursor-not-allowed items-center justify-center rounded-full bg-subtle text-muted"
          >
            <Camera size={18} />
          </button>
          <Link
            href={detailsHref}
            scroll={false}
            className="focus-ring flex h-12 shrink-0 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-black transition-colors hover:bg-accent-hover"
          >
            <Plus size={18} />
            <span className="sr-only sm:not-sr-only">Add details</span>
          </Link>
        </div>
      </div>
    </form>
  );
}
