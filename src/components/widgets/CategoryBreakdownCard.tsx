"use client";

import { useState } from "react";
import Link from "next/link";
import { ChartBar } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { cn } from "@/lib/cn";
import { formatPercent, formatRupiah } from "@/lib/formats";
import { topWithOther } from "@/lib/summary";
import type { CategoryShare } from "@/types/summary";

type Kind = "expense" | "income";

const KIND_OPTIONS: { value: Kind; label: string }[] = [
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
];

/** One hue per transaction type, matching the summary cards. */
const HUE: Record<
  Kind,
  { bg: string; icon: string; bar: string; noun: string }
> = {
  expense: {
    bg: "bg-orange-subtle",
    icon: "text-orange-strong",
    bar: "bg-orange-strong",
    noun: "expenses",
  },
  income: {
    bg: "bg-blue-subtle",
    icon: "text-blue-strong",
    bar: "bg-blue-strong",
    noun: "income",
  },
};

/** Top five categories plus "Other". */
const MAX_ROWS = 6;

type Props = {
  /** Sorted largest first. */
  expenseByCategory: CategoryShare[];
  /** Sorted largest first. */
  incomeByCategory: CategoryShare[];
  className?: string;
};

export function CategoryBreakdownCard({
  expenseByCategory,
  incomeByCategory,
  className,
}: Props) {
  const [kind, setKind] = useState<Kind>("expense");
  const hue = HUE[kind];

  const categories = kind === "expense" ? expenseByCategory : incomeByCategory;
  const rows = topWithOther(categories, MAX_ROWS);
  // Bars are scaled to the largest row so small categories stay readable.
  const largest = Math.max(1, ...rows.map((r) => r.amount));
  const hasOther = categories.length > MAX_ROWS;

  return (
    <Card className={cn(hue.bg, className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white">
            <ChartBar
              className={cn("transition-colors", hue.icon)}
              size={18}
            />
          </div>
          <h2 className="font-bold">By category</h2>
        </div>
        <SegmentedControl
          label="Transaction type"
          options={KIND_OPTIONS}
          value={kind}
          onChange={setKind}
        />
      </div>

      {rows.length === 0 ? (
        <p className="text-[13px] text-ink">No {hue.noun} in this period.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r, i) => (
            <li
              key={i}
              className="flex flex-col gap-1"
            >
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="truncate text-ink">{r.category}</span>
                <span className="shrink-0 tabular-nums text-ink">
                  <strong className="text-black">
                    {formatRupiah(r.amount)}
                  </strong>{" "}
                  · {formatPercent(r.share * 100)}
                </span>
              </div>
              <ProgressBar
                value={(r.amount / largest) * 100}
                label={`${r.category}: ${formatPercent(r.share * 100)} of ${hue.noun}`}
                fillClassName={cn("transition-colors", hue.bar)}
                trackClassName="bg-white"
              />
            </li>
          ))}
        </ul>
      )}

      {hasOther && (
        // TODO: point to the transactions page once it exists.
        <Link
          href="#"
          className={cn(
            "mt-auto self-start text-xs font-semibold hover:underline transition-colors",
            hue.icon,
          )}
        >
          View all {categories.length} categories →
        </Link>
      )}
    </Card>
  );
}
