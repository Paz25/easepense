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
    <Card className={cn("bg-orange-subtle", className)}>
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white">
          <ArrowDownRight
            className="text-orange-strong"
            size={18}
          />
        </div>
        <h2 className="font-bold">Expenses</h2>
      </div>

      <div className="flex flex-col gap-2">
        <p className="tabular-nums text-4xl font-extrabold tracking-[-0.03em] leading-[1.05]">
          {formatRupiah(spent)}
        </p>
        <p className="text-[13px] text-ink">
          Average{" "}
          <strong className="tabular-nums text-black">
            {formatRupiah(averagePerDay)}
          </strong>{" "}
          / day · day {daysElapsed} of {daysInCycle}
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] text-ink">
          <span>
            <strong className="tabular-nums text-black">
              {formatPercent(usedPercent)}
            </strong>{" "}
            of the {formatRupiah(budget)} budget
          </span>
          <span>
            Projected{" "}
            <strong className="tabular-nums text-black">
              {formatRupiah(projected)}
            </strong>
          </span>
        </div>
        <ProgressBar
          value={usedPercent}
          marker={elapsedPercent}
          label={`${formatPercent(usedPercent)} of budget used`}
          fillClassName="bg-orange-strong"
          trackClassName="bg-white"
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
