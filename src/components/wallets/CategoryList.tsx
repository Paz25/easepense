import { Plus } from "lucide-react";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { PanelLink } from "@/components/ui/PanelLink";
import {
  CATEGORY_TYPES,
  type CategorySummary,
  type CategoryType,
} from "@/types/category";

const TYPE_LABEL: Record<CategoryType, string> = {
  expense: "Expense",
  income: "Income",
};

type Props = { categories: CategorySummary[] };

/**
 * The user's categories, one group per type, each with an "Add" button.
 * A row opens the edit panel (`?editCategory=<id>`), "Add" a new one of that
 * type (`?newCategory=<type>`).
 */
export function CategoryList({ categories }: Props) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Categories</h2>

      {CATEGORY_TYPES.map((type) => (
        <div
          key={type}
          className="flex flex-col gap-2"
        >
          <header className="flex items-center justify-between gap-2 px-4">
            <h3 className="text-sm font-semibold text-muted">
              {TYPE_LABEL[type]}
            </h3>
            <PanelLink
              href={`/wallets?newCategory=${type}`}
              className="focus-ring flex h-9 items-center gap-2 rounded-full bg-subtle px-4 text-sm font-semibold transition-colors hover:bg-subtle-hover"
            >
              <Plus size={18} />
              Add
              <span className="sr-only">{type} category</span>
            </PanelLink>
          </header>

          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {categories
              .filter((c) => c.type === type)
              .map((c) => (
                <li key={c.id}>
                  <PanelLink
                    href={`/wallets?editCategory=${encodeURIComponent(c.id)}`}
                    className="focus-ring flex items-center gap-3 rounded-3xl bg-subtle p-4 transition-colors hover:bg-subtle-hover"
                  >
                    <CategoryIcon category={c} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate font-semibold">{c.name}</span>
                      {/* Expense only: where it counts on the dashboard. */}
                      {c.group && (
                        <span className="truncate text-xs text-muted">
                          {c.group}
                        </span>
                      )}
                    </div>
                  </PanelLink>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
