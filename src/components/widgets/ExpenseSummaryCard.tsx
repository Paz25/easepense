import { ArrowDownRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/cn";
import { formatPercent, formatRupiah } from "@/lib/formats";

type Props = {
  spent: number;
  /**
   * Balance as of today (selected wallet, or all of them): what the
   * spending is measured against.
   */
  balance: number;
  /** How to name `balance`, e.g. "GoPay balance" or "total balance". */
  balanceLabel: string;
  /** Spending divided by `spendingDays`. */
  averagePerDay: number;
  /** Days in the period with at least one expense. */
  spendingDays: number;
  /**
   * The balance as of today (selected wallet, or all of them) per day for the
   * rest of the period (`days`, today included). Zero or less shows "no
   * balance left". Leave out when the period doesn't contain today.
   */
  dailyBudget?: { amount: number; days: number };
  className: string;
};

export function ExpenseSummaryCard({
  spent,
  balance,
  balanceLabel,
  averagePerDay,
  spendingDays,
  dailyBudget,
  className,
}: Props) {
  // Spending as a share of the balance; with no balance left, any spending
  // fills the bar.
  const spentPercent =
    balance > 0 ? (spent / balance) * 100 : spent > 0 ? 100 : 0;

  return (
    <Card
      icon={ArrowDownRight}
      title="Expenses"
      className={cn("bg-orange-subtle", className)}
      iconClassName="text-orange-strong"
    >
      <div className="flex flex-col gap-2">
        <p className="text-hero font-extrabold tabular-nums">
          {formatRupiah(spent)}
        </p>
        <p className="text-body text-ink">
          Average{" "}
          <strong className="text-fg tabular-nums">
            {formatRupiah(averagePerDay)}
          </strong>{" "}
          / day · {spendingDays} {spendingDays === 1 ? "day" : "days"} with
          spending
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        <p className="text-body text-ink">
          {balance > 0 ? (
            <>
              <strong className="text-fg tabular-nums">
                {formatPercent(spentPercent)}
              </strong>{" "}
              of the {balanceLabel}
            </>
          ) : (
            "No balance left"
          )}
        </p>
        <ProgressBar
          value={spentPercent}
          label={`Spending is ${formatPercent(spentPercent)} of the ${balanceLabel}`}
          fillClassName="bg-orange-strong"
          trackClassName="bg-panel"
        />
        {dailyBudget && (
          <p className="text-xs text-ink">
            {dailyBudget.amount > 0 ? (
              <>
                Budget{" "}
                <strong className="text-fg tabular-nums">
                  {formatRupiah(dailyBudget.amount)}
                </strong>{" "}
                / day for the next {dailyBudget.days}{" "}
                {dailyBudget.days === 1 ? "day" : "days"}, today included
              </>
            ) : (
              // Zero or negative balance: nothing left to spread.
              <strong className="text-orange-strong">
                No balance left for the rest of this period
              </strong>
            )}
          </p>
        )}
      </div>
    </Card>
  );
}
