import { ChartPie } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { DonutChart } from "@/components/ui/DonutChart";
import { cn } from "@/lib/cn";
import { formatPercent, formatRupiah } from "@/lib/formats";
import type { GroupShare } from "@/types/summary";
import type { ExpenseGroup } from "@/types/transaction";

/** One hue for the card; groups differ by opacity. */
const SHADES: Record<ExpenseGroup, { swatch: string; stroke: string }> = {
  Needs: { swatch: "bg-orange-strong", stroke: "stroke-orange-strong" },
  Wants: { swatch: "bg-orange-strong/65", stroke: "stroke-orange-strong/65" },
  Savings: { swatch: "bg-orange-strong/40", stroke: "stroke-orange-strong/40" },
  Other: { swatch: "bg-orange-strong/20", stroke: "stroke-orange-strong/20" },
};

type Props = {
  spent: number;
  /** One entry per group, in display order. */
  expenseByGroup: GroupShare[];
  className?: string;
};

export function ExpenseGroupCard({ spent, expenseByGroup, className }: Props) {
  const largest = expenseByGroup.reduce((a, b) =>
    b.amount > a.amount ? b : a,
  );

  return (
    <Card className={cn("bg-orange-subtle", className)}>
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white">
          <ChartPie
            className="text-orange-strong"
            size={18}
          />
        </div>
        <h2 className="font-bold">Spending mix</h2>
      </div>

      {spent === 0 ? (
        <p className="text-[13px] text-ink">No expenses in this period.</p>
      ) : (
        <div className="mt-auto flex flex-col items-center justify-center gap-6">
          <DonutChart
            label="Spending by group"
            segments={expenseByGroup.map((g) => ({
              key: g.group,
              share: g.share,
              className: SHADES[g.group].stroke,
            }))}
          >
            <span className="text-xl font-bold tabular-nums">
              {formatPercent(largest.share * 100)}
            </span>
            <span className="text-xs text-ink">{largest.group}</span>
          </DonutChart>

          <ul className="flex w-full flex-col gap-2.5">
            {expenseByGroup.map((g) => (
              <li
                key={g.group}
                className="flex flex-row md:flex-col lg:flex-row items-center justify-between gap-3 text-[13px]"
              >
                <span className="flex items-center gap-2 text-ink">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2.5 shrink-0 rounded-[2px]",
                      SHADES[g.group].swatch,
                    )}
                  />
                  {g.group}
                </span>
                <span className="tabular-nums text-ink">
                  <strong className="text-black">
                    {formatRupiah(g.amount)}
                  </strong>{" "}
                  · {formatPercent(g.share * 100)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
