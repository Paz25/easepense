import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StackedBar } from "@/components/ui/StackedBar";

import { cn } from "@/lib/cn";
import { formatPercent, formatRupiah } from "@/lib/formats";
import { topWithOther } from "@/lib/summary";
import type { CategoryShare } from "@/types/summary";

/**
 * One shade per row, largest first. With transfers in, the last shade is
 * theirs, so the categories shrink to the top one plus "Other".
 */
const SHADES = ["bg-blue-strong", "bg-blue-strong/60", "bg-blue-strong/30"];

type Props = {
  income: number;
  /** Sorted largest first. */
  incomeByCategory: CategoryShare[];
  /**
   * Moved in from the user's other wallets in the period; not income. Only
   * when one wallet is selected (across all wallets transfers cancel out).
   */
  transferIn?: number;
  className: string;
};

export function IncomeSummaryCard({
  income,
  incomeByCategory,
  transferIn = 0,
  className,
}: Props) {
  const hasTransfers = transferIn > 0;
  // Everything that came in: the hero figure and the base of every share.
  const total = income + transferIn;

  const rows = [
    ...topWithOther(
      incomeByCategory,
      hasTransfers ? SHADES.length - 1 : SHADES.length,
    ).map((c, i) => ({
      label: c.category,
      amount: c.amount,
      shade: SHADES[i],
    })),
    ...(hasTransfers
      ? [
          {
            label: "Transfer in",
            amount: transferIn,
            shade: SHADES[SHADES.length - 1],
          },
        ]
      : []),
  ];

  return (
    <Card
      icon={ArrowUpRight}
      title="Money In"
      className={cn("bg-blue-subtle", className)}
      iconClassName="text-blue-strong"
    >
      <p className="tabular-nums text-hero font-extrabold">
        {formatRupiah(total)}
      </p>

      <div className="mt-auto flex flex-col gap-3">
        {rows.length === 0 ? (
          <p className="text-body text-ink">No income in this cycle.</p>
        ) : (
          <>
            <StackedBar
              label="Composition of money in"
              segments={rows.map((r) => ({
                key: r.label,
                share: total > 0 ? r.amount / total : 0,
                className: r.shade,
              }))}
            />
            <ul className="flex flex-col gap-2.5">
              {rows.map((r) => (
                <li
                  key={r.label}
                  className="flex items-center justify-between gap-2 text-body"
                >
                  <span className="flex items-center gap-2 text-ink">
                    <span
                      aria-hidden="true"
                      className={cn("size-2.5 shrink-0 rounded-[2px]", r.shade)}
                    />
                    {r.label}
                  </span>
                  <span className="flex items-center gap-2 tabular-nums">
                    <span className="font-semibold">
                      {formatRupiah(r.amount)}
                    </span>
                    {/* Share of everything that came in. */}
                    <span className="w-9 text-right text-ink">
                      {formatPercent(total > 0 ? (r.amount / total) * 100 : 0)}
                    </span>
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
