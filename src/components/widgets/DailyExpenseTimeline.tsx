"use client";

import { useState } from "react";
import { ChartColumn } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { BarChart, type BarDatum } from "@/components/ui/BarChart";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { cn } from "@/lib/cn";
import { formatDateWithWeekday, formatRupiah } from "@/lib/formats";
import type { ISODate } from "@/types/cycle";
import type { DailyPoint } from "@/types/summary";

type Mode = "daily" | "cumulative";

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "cumulative", label: "Cumulative" },
];

const BAR = {
  idle: "bg-orange",
  selected: "bg-rail",
  upcoming: "bg-rail-icon",
};

const LEGEND = [
  { label: "Expenses", className: BAR.idle },
  { label: "Selected", className: BAR.selected },
  { label: "Upcoming", className: BAR.upcoming },
];

type Props = {
  points: DailyPoint[];
  today: ISODate;
  avgDaily: number;
  budget: number;
  className?: string;
};

export function DailyExpenseTimeline({
  points,
  today,
  avgDaily,
  budget,
  className,
}: Props) {
  const [mode, setMode] = useState<Mode>("daily");
  const [selectedDate, setSelectedDate] = useState<ISODate | null>(null);

  const isUpcoming = (p: DailyPoint) => p.date > today;

  // Today; the last day for a past period; the first day for a future one.
  const defaultIndex = Math.max(
    points.findLastIndex((p) => !isUpcoming(p)),
    0,
  );
  // Falls back to the default when the picked date isn't in this range.
  const picked = points.findIndex((p) => p.date === selectedDate);
  const active = picked >= 0 ? picked : defaultIndex;
  const activePoint = points[active];

  const values = points.map((p) =>
    isUpcoming(p) ? 0 : mode === "daily" ? p.amount : p.cumulative,
  );

  const refLine =
    mode === "daily"
      ? { value: avgDaily, label: `Average ${formatRupiah(avgDaily)}` }
      : { value: budget, label: `Budget ${formatRupiah(budget)}` };
  const max = Math.max(1, refLine.value, ...values);

  const last = points.length - 1;
  const data: BarDatum[] = points.map((p, i) => ({
    key: p.date,
    value: values[i],
    muted: isUpcoming(p),
    tick:
      i === 0 || i === last || (i + 1) % 5 === 0
        ? String(Number(p.date.slice(8)))
        : "",
    label: `${formatDateWithWeekday(p.date)}: ${
      isUpcoming(p) ? "upcoming" : formatRupiah(values[i])
    }`,
  }));

  const readout =
    (mode === "cumulative" ? "Total through " : "") +
    formatDateWithWeekday(activePoint.date) +
    (activePoint.date === today ? " (today)" : "");

  return (
    <Card className={cn("bg-surface", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white">
            <ChartColumn
              className="text-orange-strong"
              size={18}
            />
          </div>
          <h2 className="font-bold">Daily expenses</h2>
        </div>
        <SegmentedControl
          label="Chart mode"
          options={MODE_OPTIONS}
          value={mode}
          onChange={setMode}
        />
      </div>

      <p
        className="text-[13px] text-ink"
        aria-live="polite"
      >
        {readout} ·{" "}
        <strong className="tabular-nums text-black">
          {isUpcoming(activePoint) ? "upcoming" : formatRupiah(values[active])}
        </strong>
      </p>

      <BarChart
        data={data}
        max={max}
        label="Spending per day in this period"
        selectedIndex={active}
        onSelect={(i) => setSelectedDate(points[i].date)}
        refLine={refLine}
        barClassName={BAR.idle}
        selectedClassName={BAR.selected}
        mutedClassName={BAR.upcoming}
      />

      <ul className="mt-auto flex flex-wrap gap-4 text-xs text-ink">
        {LEGEND.map((item) => (
          <li
            key={item.label}
            className="flex items-center gap-2"
          >
            <span
              aria-hidden="true"
              className={cn("size-2.5 shrink-0 rounded-[2px]", item.className)}
            />
            {item.label}
          </li>
        ))}
      </ul>
    </Card>
  );
}
