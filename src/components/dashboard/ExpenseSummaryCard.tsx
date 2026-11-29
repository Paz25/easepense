import { ArrowDownRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";

import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/formats";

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
  const ahead = 4297000 > 30;
  const over = 50 >= 100;

  return (
    <Card
      title="Expenses"
      icon={ArrowDownRight}
      iconClassName="text-orange-strong"
      className={cn("bg-orange-subtle", className)}
    >
      <div className="flex flex-col gap-2">
        <p className="tabular-nums text-4xl font-extrabold tracking-[-0.03em] leading-[1.05]">
          Rp 3.255.000
        </p>
        <p className="text-[13px] text-ink">
          Average{" "}
          <strong className="tabular-nums text-black">Rp 180.833</strong> / day
          · day 18 of 30
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] text-ink">
          <span>
            <strong className="tabular-nums text-black">81%</strong> of the
            Rp 4.000.000 budget
          </span>
          <span>
            Projected{" "}
            <strong className="tabular-nums text-black">Rp 5.425.000</strong>
          </span>
        </div>
        <ProgressBar
          value={(spent / budget) * 100}
          marker={(daysElapsed / daysInCycle) * 100}
          label={`${Math.round((spent / budget) * 100)}% of budget used`}
          fillClassName="bg-orange-strong"
          trackClassName="bg-white"
        />
        <p className="text-xs text-ink">
          {over
            ? "This cycle's budget is used up."
            : ahead
              ? `Spending ahead of pace (${formatPercent(30)} of the cycle elapsed).`
              : `Spending below pace (${formatPercent(30)} of the cycle elapsed).`}
        </p>
      </div>
    </Card>
  );
}
