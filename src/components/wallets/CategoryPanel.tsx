"use client";

import { useId, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { Field, INPUT_CLASS } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { SidePanel, type PanelControls } from "@/components/ui/SidePanel";
import { cn } from "@/lib/cn";
import { deleteCategory, saveCategory } from "@/app/(app)/wallets/actions";
import type { FormState } from "@/app/(app)/transactions/actions";
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  CATEGORY_TYPES,
  EXPENSE_GROUPS,
  type CategoryColor,
  type CategoryIconName,
  type CategorySummary,
  type CategoryType,
} from "@/types/category";

/** The selected swatch: a ring, set off from it by the panel's colour. */
const SELECTED = "ring-2 ring-fg ring-offset-2 ring-offset-panel";
/**
 * Keyboard focus on a swatch's hidden radio, drawn on the swatch: the same
 * outline as `focus-ring`, pushed out past the selection ring.
 */
const FOCUS =
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-fg/50";

type Props = {
  /** The category being edited; leave out to create a new one. */
  category?: CategorySummary;
  /** Which list it belongs to (an edit keeps its own type). */
  type: CategoryType;
  /** The page to go back to when the panel closes. */
  returnTo: string;
};

/**
 * Opens the panel from the URL, read in the browser: `?editCategory=<id>`
 * edits that category, `?newCategory=<type>` adds one of that type. Its own
 * params, so it doesn't clash with the wallet panel's `?edit` / `?new`.
 */
export function CategoryPanelFromUrl({
  categories,
  returnTo,
}: {
  categories: CategorySummary[];
  returnTo: string;
}) {
  const searchParams = useSearchParams();
  const editing = categories.find(
    (c) => c.id === searchParams.get("editCategory"),
  );
  const type =
    editing?.type ??
    CATEGORY_TYPES.find((t) => t === searchParams.get("newCategory"));
  if (!type) return null;
  return (
    <CategoryPanel
      // A new key starts the form fresh when switching categories.
      key={editing?.id ?? `new-${type}`}
      category={editing}
      type={type}
      returnTo={returnTo}
    />
  );
}

/** Side panel to add or edit a category (name, group, icon, colour), or delete it. */
export function CategoryPanel({ category: c, type, returnTo }: Props) {
  // One transition for both save and delete: either one disables the buttons.
  const [pending, startPending] = useTransition();
  const [errors, setErrors] = useState<FormState["errors"]>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  // The chosen look. Kept here, not just in the form, so each picker can
  // preview the other's choice (icons in the chosen colour and back).
  const [icon, setIcon] = useState<CategoryIconName>(c?.icon ?? "ellipsis");
  const [color, setColor] = useState<CategoryColor>(c?.color ?? "gray");
  const iconLabelId = useId();
  const colorLabelId = useId();
  // Only an unused category may be deleted (the server checks again); the
  // last one of its type is refused by the server.
  const canDelete = c !== undefined && !c.used;

  function onSubmit(
    e: React.FormEvent<HTMLFormElement>,
    close: PanelControls["close"],
  ) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startPending(async () => {
      const result = await saveCategory(c?.id ?? null, formData);
      if (Object.keys(result.errors).length > 0) setErrors(result.errors);
      else close();
    });
  }

  /** First tap asks for confirmation; the second deletes, then slides out. */
  function onDelete(close: PanelControls["close"]) {
    if (!c) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    startPending(async () => {
      const result = await deleteCategory(c.id);
      if (Object.keys(result.errors).length > 0) setErrors(result.errors);
      else close();
    });
  }

  return (
    <SidePanel
      title={`${c ? "Edit" : "New"} ${type} category`}
      returnTo={returnTo}
    >
      {({ close, closing }) => (
        <form
          onSubmit={(e) => onSubmit(e, close)}
          className="flex flex-1 flex-col gap-4"
        >
          {/* Read for a new category only; an edit keeps its type. */}
          <input
            type="hidden"
            name="type"
            value={type}
          />

          <Field
            label="Name"
            error={errors.name}
          >
            <input
              name="name"
              required
              maxLength={40}
              autoFocus={!c}
              defaultValue={c?.name}
              placeholder={
                type === "expense" ? "e.g. Pets, Gifts" : "e.g. Freelance"
              }
              className={INPUT_CLASS}
            />
          </Field>

          {type === "expense" && (
            <Field
              label="Group"
              error={errors.group}
              hint="Where its spending counts on the dashboard."
            >
              <Select
                className="h-12 w-full"
                name="group"
                aria-label="Group"
                options={EXPENSE_GROUPS.map((g) => ({ value: g, label: g }))}
                defaultValue={c?.group ?? "Other"}
              />
            </Field>
          )}

          {/* Radio groups, not `Field`: a <label> can't hold several controls. */}
          <div className="flex flex-col gap-2">
            <span
              id={iconLabelId}
              className="text-sm font-semibold"
            >
              Icon
            </span>
            <div
              role="radiogroup"
              aria-labelledby={iconLabelId}
              className="flex flex-wrap gap-2"
            >
              {CATEGORY_ICONS.map((i) => (
                <label
                  key={i}
                  className={cn(
                    "cursor-pointer rounded-full",
                    FOCUS,
                    i === icon && SELECTED,
                  )}
                >
                  <input
                    type="radio"
                    name="icon"
                    value={i}
                    checked={i === icon}
                    onChange={() => setIcon(i)}
                    aria-label={i.replaceAll("-", " ")}
                    className="sr-only"
                  />
                  <CategoryIcon category={{ icon: i, color }} />
                </label>
              ))}
            </div>
            {errors.icon && (
              <span className="text-xs text-danger-strong">{errors.icon}</span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span
              id={colorLabelId}
              className="text-sm font-semibold"
            >
              Colour
            </span>
            <div
              role="radiogroup"
              aria-labelledby={colorLabelId}
              className="flex flex-wrap gap-2"
            >
              {CATEGORY_COLORS.map((col) => (
                <label
                  key={col}
                  className={cn(
                    "cursor-pointer rounded-full",
                    FOCUS,
                    col === color && SELECTED,
                  )}
                >
                  <input
                    type="radio"
                    name="color"
                    value={col}
                    checked={col === color}
                    onChange={() => setColor(col)}
                    aria-label={col}
                    className="sr-only"
                  />
                  <CategoryIcon category={{ icon, color: col }} />
                </label>
              ))}
            </div>
            {errors.color && (
              <span className="text-xs text-danger-strong">{errors.color}</span>
            )}
          </div>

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
            {c && !canDelete && (
              // Why there's no Delete button, instead of one that would fail.
              <span className="text-xs text-muted">
                Used by transactions, so it can&apos;t be deleted.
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
