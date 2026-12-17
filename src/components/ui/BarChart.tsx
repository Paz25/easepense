import { cn } from "@/lib/cn";

export type BarDatum = {
  key: string;
  value: number;
  /** Axis label under the bar; empty string for none. */
  tick: string;
  /** Drawn faded (e.g. a day that hasn't happened yet). */
  muted?: boolean;
  /** Screen-reader label for the bar. */
  label: string;
};

type BarChartProps = {
  data: BarDatum[];
  /** Value at the top of the chart. */
  max: number;
  label: string;
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  /** Dotted line budget limit */
  refLine?: { value: number; label: string };
  height?: number;
  barClassName?: string;
  selectedClassName?: string;
  mutedClassName?: string;
};

export function BarChart({
  data,
  max,
  label,
  selectedIndex,
  onSelect,
  refLine,
  height = 220,
  barClassName = "bg-expense",
  selectedClassName = "bg-ink",
  mutedClassName = "bg-future",
}: BarChartProps) {
  const percent = (value: number) => Math.min(100, (value / max) * 100);

  return (
    <div>
      <div
        role="group"
        aria-label={label}
        className="relative flex h-40 items-end gap-1"
      >
        {refLine && (
          <div
            className="pointer-events-none absolute inset-x-0 z-10 border-t-[1.5px] border-dashed border-ref transition-[bottom] duration-300 ease-out"
            style={{ bottom: `${percent(refLine.value)}%` }}
          >
            <span className="absolute -top-6 right-0 rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-ink-soft">
              {refLine.label}
            </span>
          </div>
        )}

        <div
          role="group"
          aria-label={label}
          className="absolute inset-0 flex items-end gap-1"
        >
          {data.map((d, i) => {
            const selected = i === selectedIndex;
            return (
              <button
                key={i}
                type="button"
                aria-label={d.label}
                aria-pressed={selected}
                disabled={d.muted}
                onMouseEnter={() => onSelect?.(i)}
                onFocus={() => onSelect?.(i)}
                onClick={() => onSelect?.(i)}
                className="flex h-full min-w-0 flex-1 items-end rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default"
              >
                <span
                  className={cn(
                    "block w-full min-h-1.5 rounded-t-md rounded-b-[3px] transition-[height,background-color] duration-300 ease-out",
                    d.muted
                      ? mutedClassName
                      : selected
                        ? selectedClassName
                        : barClassName,
                  )}
                  style={{ height: `${percent(d.value)}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="mt-2 flex gap-1"
      >
        {data.map((d, i) => (
          <span
            key={i}
            className="min-w-0 flex-1 text-center text-[11px] tabular-nums text-muted"
          >
            {d.tick}
          </span>
        ))}
      </div>
    </div>
  );
}
