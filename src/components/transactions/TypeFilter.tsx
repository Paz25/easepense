import Link from "next/link";
import { cn } from "@/lib/cn";
import type { TransactionType } from "@/types/transaction";

const OPTIONS: { value?: TransactionType; label: string }[] = [
  { label: "All" },
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
];

type Props = {
  /** The type being shown; undefined means all types. */
  active?: TransactionType;
  /** The list URL showing the given type (or all types when undefined). */
  href: (type?: TransactionType) => string;
};

export function TypeFilter({ active, href }: Props) {
  return (
    <nav aria-label="Filter by type" className="flex flex-wrap gap-2">
      {OPTIONS.map(({ value, label }) => {
        const isActive = value === active;

        return (
          <Link
            key={label}
            href={href(value)}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "focus-ring flex h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors",
              isActive ? "bg-fg text-panel" : "bg-subtle hover:bg-subtle-hover",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
