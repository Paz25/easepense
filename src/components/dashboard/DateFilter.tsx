"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { rememberPeriod } from "@/app/(app)/actions";
import { cn } from "@/lib/cn";
import {
  formatMonth,
  formatRange,
  getMonthDays,
  monthOf,
  shiftMonth,
  shiftPeriod,
} from "@/lib/cycle";
import type { CycleRule, ISODate, Period, YearMonth } from "@/types/cycle";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

type Props = { rule: CycleRule; period: Period; current: Period };

export default function DateFilter({ rule, period, current }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<YearMonth>(() =>
    monthOf(period.startDate),
  );

  const [draftStart, setDraftStart] = useState<ISODate | null>(null);
  const [hovered, setHovered] = useState<ISODate | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const atLatestPeriod = period.endDate >= current.endDate;
  const latestMonth = monthOf(current.endDate);
  const atLatestMonth =
    month.year * 12 + month.month >= latestMonth.year * 12 + latestMonth.month;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle() {
    if (!open) setMonth(monthOf(period.startDate));
    setDraftStart(null);
    setOpen((o) => !o);
  }

  /**
   * Changes the period in the URL, keeping its other params (e.g. `?type=`),
   * and saves it as the user's default. The save isn't awaited: Next lets the
   * navigation go ahead of a pending action, and the save still completes.
   * A failed save only loses the default, so it's ignored.
   */
  function apply(next: Period) {
    rememberPeriod(next).catch(() => {});
    const query = new URLSearchParams(searchParams);
    query.set("from", next.startDate);
    query.set("to", next.endDate);
    router.push(`${pathname}?${query}`);
  }

  function stepPeriod(direction: -1 | 1) {
    setOpen(false);
    apply(shiftPeriod(rule, period, direction));
  }

  /** First click sets the start, second click sets the end and applies. */
  function pickDay(day: ISODate) {
    if (!draftStart || day < draftStart) {
      setDraftStart(day);
      return;
    }

    apply({ startDate: draftStart, endDate: day });

    setDraftStart(null);
    setOpen(false);
  }

  // While picking, preview the range up to the hovered day.
  const shown: { startDate: ISODate; endDate: ISODate | null } = draftStart
    ? {
        startDate: draftStart,
        endDate: hovered && hovered >= draftStart ? hovered : null,
      }
    : period;
  const hasBand = shown.endDate !== null && shown.startDate !== shown.endDate;

  return (
    // Phones: one full-width row, the range button takes what the arrows leave.
    // `relative` is on the row so the calendar can span it on phones.
    <div
      ref={rootRef}
      className="relative flex w-full items-center gap-2 sm:w-auto"
    >
      <button
        type="button"
        aria-label="Previous period"
        onClick={() => stepPeriod(-1)}
        className="focus-ring flex items-center justify-center size-12 shrink-0 rounded-full bg-subtle hover:bg-subtle-hover transition-colors cursor-pointer"
      >
        <ChevronLeft size={18} />
      </button>

      <div className="min-w-0 flex-1 sm:flex-none">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="focus-ring flex items-center gap-2 w-full sm:w-65 h-12 px-4 rounded-full bg-subtle hover:bg-subtle-hover transition-colors cursor-pointer"
        >
          {/* Hidden on phones: the range text needs the room. */}
          <Calendar
            size={18}
            className="hidden shrink-0 sm:block"
          />
          <span className="flex-1 text-sm font-semibold text-left truncate">
            {formatRange(period)}
          </span>
          <ChevronDown
            size={18}
            className={cn(
              "shrink-0 transition-transform",
              open && "rotate-180",
            )}
          />
        </button>

        <div
          role="dialog"
          aria-label="Date filter"
          inert={!open}
          className={cn(
            // Phones: as wide as the row; from `sm`: 320px, right-aligned.
            "absolute inset-x-0 top-full z-20 mt-2 rounded-3xl bg-panel p-4 shadow-xl ring-1 ring-black/5 sm:left-auto sm:w-80 dark:ring-white/10",
            "origin-top transition duration-200 ease-out sm:origin-top-right",
            open
              ? "opacity-100 scale-100"
              : "pointer-events-none opacity-0 scale-95",
          )}
        >
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setMonth(shiftMonth(month, -1))}
              className="focus-ring flex items-center justify-center size-9 rounded-full hover:bg-subtle transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="font-semibold">{formatMonth(month)}</span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonth(shiftMonth(month, 1))}
              disabled={atLatestMonth}
              className="focus-ring flex items-center justify-center size-9 rounded-full hover:bg-subtle transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 mb-1 text-center text-xs text-muted">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div
            className="grid grid-cols-7 gap-y-1"
            onPointerLeave={() => setHovered(null)}
          >
            {getMonthDays(month).map((day, i) => {
              if (!day) return <div key={`blank-${i}`} />;

              const isStart = day === shown.startDate;
              const isEnd = day === shown.endDate;
              const inRange =
                shown.endDate !== null &&
                day > shown.startDate &&
                day < shown.endDate;

              return (
                <div
                  key={day}
                  className={cn(
                    "flex justify-center",
                    inRange && "bg-subtle-hover",
                    // Half-band on the edges so the range joins the end circles.
                    isStart &&
                      hasBand &&
                      "bg-linear-to-r from-transparent from-50% to-subtle-hover to-50%",
                    isEnd &&
                      hasBand &&
                      "bg-linear-to-l from-transparent from-50% to-subtle-hover to-50%",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => pickDay(day)}
                    onPointerEnter={() => setHovered(day)}
                    aria-pressed={isStart || isEnd}
                    className={cn(
                      "focus-ring size-9 rounded-full text-sm transition-colors duration-150",
                      isStart || isEnd ? "bg-fg text-panel" : "hover:bg-subtle",
                    )}
                  >
                    {Number(day.slice(8))}
                  </button>
                </div>
              );
            })}
          </div>

          <p className="mt-3 text-center text-xs text-muted">
            {draftStart ? "Select end date" : "Select start date"}
          </p>
        </div>
      </div>

      <button
        type="button"
        aria-label="Next period"
        onClick={() => stepPeriod(1)}
        disabled={atLatestPeriod}
        className="focus-ring flex items-center justify-center size-12 shrink-0 rounded-full bg-subtle hover:bg-subtle-hover transition-colors cursor-pointer disabled:opacity-30 disabled:hover:bg-subtle disabled:cursor-default"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
