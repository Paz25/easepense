import { ArrowDownRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StackedBar } from "@/components/ui/StackedBar";
import { cn } from "@/lib/cn";
import { formatPercent, formatRupiah } from "@/lib/formats";

type Props = {
  spent: number;
  /**
   * Money there was to spend in the period (selected wallet, or all of
   * them): the balance at its start plus everything that came in. What the
   * spending is measured against.
   */
  available: number;
  /** Where `available` was, e.g. "in GoPay" or "across all wallets". */
  availableLabel: string;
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
  /**
   * Moved out to the user's other wallets in the period; not spending. Only
   * when one wallet is selected (across all wallets transfers cancel out).
   */
  transferOut?: number;
  className: string;
};

export function ExpenseSummaryCard({
  spent,
  available,
  availableLabel,
  averagePerDay,
  spendingDays,
  dailyBudget,
  transferOut = 0,
  className,
}: Props) {
  // Bar segments and legend rows, in the same order. "Transfer out" only when
  // the selected wallet sent some; it gets the faintest shade, like
  // "Transfer in" on the Money In card.
  const legend = [
    { label: "Expenses", amount: spent, shade: "bg-orange-strong" },
    ...(transferOut > 0
      ? [
          {
            label: "Transfer out",
            amount: transferOut,
            shade: "bg-orange-strong/30",
          },
        ]
      : []),
  ];
  // Shares are of the money available; the empty track at the end is what's
  // left. With nothing available, whatever left fills the bar instead.
  const base = available > 0 ? available : spent + transferOut;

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
          {available > 0 ? (
            <>
              <strong className="text-fg tabular-nums">
                {formatRupiah(available)}
              </strong>{" "}
              available {availableLabel}
            </>
          ) : (
            "No money available this period"
          )}
        </p>
        <div className="flex flex-col gap-3">
          <StackedBar
            label={`Of the ${formatRupiah(available)} available ${availableLabel}: ${legend
              .map((r) => `${r.label.toLowerCase()} ${formatRupiah(r.amount)}`)
              .join(", ")}`}
            segments={legend.map((r) => ({
              key: r.label,
              share: base > 0 ? r.amount / base : 0,
              className: r.shade,
            }))}
          />
          <ul className="flex flex-col gap-2.5">
            {legend.map((r) => (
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
                  {/* Share of the money available; none without any. */}
                  <span className="w-9 text-right text-ink">
                    {available > 0
                      ? formatPercent((r.amount / available) * 100)
                      : "–"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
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
