"use client";
import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  formatMonth,
  formatRange,
  getCycle,
  getMonthDays,
  isSameDay,
  shiftMonth,
} from "@/lib/cycle";
import type { Cycle, YearMonth } from "@/types/cycle";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** `current` is today's cycle month: the latest month you can step to. */
type Props = { current: YearMonth; startDay: number };

export default function DateFilter({ current, startDay }: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(current);
  const [range, setRange] = useState<Cycle>(() => getCycle(current, startDay));
  // First click of a custom range, waiting for the second.
  const [draftStart, setDraftStart] = useState<Date | null>(null);
  const [hovered, setHovered] = useState<Date | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const atLatestMonth =
    month.year === current.year && month.month === current.month;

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
    setDraftStart(null);
    setOpen((o) => !o);
  }

  /** Arrows select the whole cycle of the new month. */
  function stepMonth(delta: number) {
    const next = shiftMonth(month, delta);
    setMonth(next);
    setRange(getCycle(next, startDay));
    setDraftStart(null);
  }

  /** First click sets the start, second click sets the end and applies. */
  function pickDay(day: Date) {
    if (!draftStart || day.getTime() < draftStart.getTime()) {
      setDraftStart(day);
      return;
    }
    setRange({ start: draftStart, end: day });
    setDraftStart(null);
    setOpen(false);
  }

  // While picking, preview the range up to the hovered day.
  const shown: { start: Date; end: Date | null } = draftStart
    ? {
        start: draftStart,
        end:
          hovered && hovered.getTime() >= draftStart.getTime() ? hovered : null,
      }
    : range;
  const hasBand = shown.end !== null && !isSameDay(shown.start, shown.end);

  return (
    <div
      ref={rootRef}
      className="relative"
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex items-center gap-2 w-65 h-12 px-4 rounded-full bg-subtle hover:bg-subtle-hover transition-colors cursor-pointer"
      >
        <Calendar
          size={18}
          className="shrink-0"
        />
        <span className="flex-1 text-sm font-semibold text-left truncate">
          {formatRange(range)}
        </span>
        <ChevronDown
          size={18}
          className={cn("shrink-0 transition-transform", open && "rotate-180")}
        />
      </button>

      <div
        role="dialog"
        aria-label="Date filter"
        inert={!open}
        className={cn(
          "absolute right-0 top-full z-20 mt-2 w-80 rounded-3xl bg-white p-4 shadow-xl ring-1 ring-black/5",
          "origin-top-right transition duration-200 ease-out",
          open
            ? "opacity-100 scale-100"
            : "pointer-events-none opacity-0 scale-95",
        )}
      >
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => stepMonth(-1)}
            className="flex items-center justify-center size-9 rounded-full hover:bg-subtle transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="font-semibold">{formatMonth(month)}</span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => stepMonth(1)}
            disabled={atLatestMonth}
            className="flex items-center justify-center size-9 rounded-full hover:bg-subtle transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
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

            const isStart = isSameDay(day, shown.start);
            const isEnd = shown.end !== null && isSameDay(day, shown.end);
            const inRange =
              shown.end !== null &&
              day.getTime() > shown.start.getTime() &&
              day.getTime() < shown.end.getTime();

            return (
              <div
                key={day.getTime()}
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
                    "size-9 rounded-full text-sm transition-colors duration-150",
                    isStart || isEnd
                      ? "bg-black text-white"
                      : "hover:bg-ink/15",
                  )}
                >
                  {day.getUTCDate()}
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
  );
}
