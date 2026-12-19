import { ArrowDownRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";

import { cn } from "@/lib/cn";
import { formatPercent, formatRupiah } from "@/lib/formats";

type Props = {
  spent: number;
  budget: number;
  daysElapsed: number;
  daysInCycle: number;
  className: string;
};

export function ExpenseSummaryCard({
  spent,
  budget,
  daysElapsed,
  daysInCycle,
  className,
}: Props) {
  const averagePerDay = daysElapsed > 0 ? spent / daysElapsed : 0;
  const projected = averagePerDay * daysInCycle;
  const usedPercent = budget > 0 ? (spent / budget) * 100 : 0;
  const elapsedPercent = (daysElapsed / daysInCycle) * 100;
  const over = usedPercent >= 100;
  const ahead = usedPercent > elapsedPercent;

  return (
    <Card
      icon={ArrowDownRight}
      title="Expenses"
      className={cn("bg-orange-subtle", className)}
      iconClassName="text-orange-strong"
    >
      <div className="flex flex-col gap-2">
        <p className="tabular-nums text-hero font-extrabold">
          {formatRupiah(spent)}
        </p>
        <p className="text-body text-ink">
          Average{" "}
          <strong className="tabular-nums text-fg">
            {formatRupiah(averagePerDay)}
          </strong>{" "}
          / day · day {daysElapsed} of {daysInCycle}
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-body text-ink">
          <span>
            <strong className="tabular-nums text-fg">
              {formatPercent(usedPercent)}
            </strong>{" "}
            of the {formatRupiah(budget)} budget
          </span>
          <span>
            Projected{" "}
            <strong className="tabular-nums text-fg">
              {formatRupiah(projected)}
            </strong>
          </span>
        </div>
        <ProgressBar
          value={usedPercent}
          marker={elapsedPercent}
          label={`${formatPercent(usedPercent)} of budget used`}
          fillClassName="bg-orange-strong"
          trackClassName="bg-panel"
        />

        {over ? (
          <span className="text-xs text-ink">
            This cycle&apos;s budget is used up.
          </span>
        ) : (
          <span className="text-xs text-ink">
            <strong className={cn(ahead && "text-orange-strong")}>
              {ahead ? "Spending ahead of pace" : "Spending below pace"}
            </strong>{" "}
            ({formatPercent(elapsedPercent)} of the cycle elapsed).
          </span>
        )}
      </div>
    </Card>
  );
}
