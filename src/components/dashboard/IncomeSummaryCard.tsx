import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatPercent, formatRupiah } from "@/lib/formats";
import { Card } from "@/components/ui/Card";
import { StackedBar } from "@/components/ui/StackedBar";

const INCOME_CATEGORY_COLOR: Record<string, string> = {
  Salary: "bg-blue",
  Freelance: "bg-blue/60",
  Other: "bg-blue/30",
};

type Props = {
  summary: {
    incomeByCategory: {
      category: string;
      amount: number;
      /** Share, 0–1. */
      share: number;
    }[];
  };
  spent: number;
  budget: number;
  daysElapsed: number;
  daysInCycle: number;
  className: string;
};

export function IncomeSummaryCard({
  summary,
  spent,
  budget,
  daysElapsed,
  daysInCycle,
  className,
}: Props) {
  return (
    <Card
      title="Income"
      icon={ArrowUpRight}
      iconClassName="text-blue"
      className={cn("bg-blue-subtle", className)}
    >
      <div className="flex flex-col gap-2">
        <p className="tabular-nums text-4xl font-extrabold tracking-[-0.03em] leading-[1.05]">
          Rp 2.825.000
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <StackedBar
          label="Per category composition"
          segments={summary.incomeByCategory.map((c) => ({
            key: c.category,
            share: c.share,
            className: INCOME_CATEGORY_COLOR[c.category],
          }))}
        />
        <ul className="flex flex-col gap-2.5">
          {summary.incomeByCategory.map((c) => (
            <li
              key={c.category}
              className="flex items-center justify-between text-[13px]"
            >
              <span className="flex items-center gap-2 text-ink">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2.5 shrink-0 rounded-[2px]",
                    INCOME_CATEGORY_COLOR[c.category],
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
      </div>
    </Card>
  );
}
