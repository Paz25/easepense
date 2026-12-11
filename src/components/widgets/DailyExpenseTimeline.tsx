"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";

import { cn } from "@/lib/cn";
import { formatDateWithWeekday, formatRupiah } from "@/lib/formats";

export type DailyPoint = {
  date: string;
  amount: number;
  cumulative: number;
  isFuture: boolean;
};

type Mode = "daily" | "cumulative";

type Props = {
  points: DailyPoint[];
  //   avgDaily: number;
  //   budget: number;
  className?: string;
};

export function DailyExpenseTimeline({
  points,
  //   avgDaily,
  //   budget,
  className,
}: Props) {
  const [mode, setMode] = useState<Mode>("daily");
  const [selected, setSelected] = useState<number | null>(null);

  let todayIndex = 0;
  points.forEach((p, i) => {
    if (!p.isFuture) todayIndex = i;
  });
  const active = selected ?? todayIndex;

  // Get active point from cursor pointer
  const activePoint = points[active];
  const readoutLabel =
    (mode === "cumulative" ? "Total s.d. " : "") +
    formatDateWithWeekday(activePoint.date) +
    (active === todayIndex ? " (hari ini)" : "");

  // const readoutLabel =
  // (mode === "cumulative" ? "Total s.d. " : "") +
  // formatDateWithWeekday(activePoint.date) +
  // (active === todayIndex ? " (hari ini)" : "");

  return (
    <Card className={cn("bg-surface", className)}>
      <div className="flex items-center gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-bold">Daily expenses timeline</h2>
          <p
            className="text-[13px] text-muted"
            aria-live="polite"
          >
            {readoutLabel} ·{" "}
            <strong className="tabular-nums text-ink">
              {/* {formatRupiah(values[active])} */}
            </strong>
          </p>
        </div>
      </div>
    </Card>
  );
}
