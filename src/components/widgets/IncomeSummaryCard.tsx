import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StackedBar } from "@/components/ui/StackedBar";

import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/formats";

/** One shade per row, largest first; anything past the second becomes "Other". */
const SHADES = ["bg-blue-strong", "bg-blue-strong/60", "bg-blue-strong/30"];

type CategoryShare = {
  category: string;
  amount: number;
  /** Share, 0–1. */
  share: number;
};

type Props = {
  income: number;
  /** Sorted largest first. */
  incomeByCategory: CategoryShare[];
  className: string;
};

/** Top two categories, the rest summed into "Other". */
function topWithOther(items: CategoryShare[]): CategoryShare[] {
  if (items.length <= SHADES.length) return items;
  const rest = items.slice(SHADES.length - 1);
  return [
    ...items.slice(0, SHADES.length - 1),
    {
      category: "Other",
      amount: rest.reduce((sum, c) => sum + c.amount, 0),
      share: rest.reduce((sum, c) => sum + c.share, 0),
    },
  ];
}

export function IncomeSummaryCard({
  income,
  incomeByCategory,
  className,
}: Props) {
  const rows = topWithOther(incomeByCategory);

  return (
    <Card
      icon={ArrowUpRight}
      title="Income"
      className={cn("bg-blue-subtle", className)}
      iconClassName="text-blue-strong"
    >
      <p className="tabular-nums text-hero font-extrabold">
        {formatRupiah(income)}
      </p>

      <div className="mt-auto flex flex-col gap-3">
        {rows.length === 0 ? (
          <p className="text-body text-ink">No income in this cycle.</p>
        ) : (
          <>
            <StackedBar
              label="Per category composition"
              segments={rows.map((c, i) => ({
                key: c.category,
                share: c.share,
                className: SHADES[i],
              }))}
            />
            <ul className="flex flex-col gap-2.5">
              {rows.map((c, i) => (
                <li
                  key={c.category}
                  className="flex items-center justify-between text-body"
                >
                  <span className="flex items-center gap-2 text-ink">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2.5 shrink-0 rounded-[2px]",
                        SHADES[i],
                      )}
                    />
                    {c.category}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {formatRupiah(c.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Card>
  );
}
