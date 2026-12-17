import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type DonutSegment = {
  key: string;
  /** Share, 0–1. */
  share: number;
  /** Stroke color, e.g. `stroke-blue`. */
  className: string;
};

const SIZE = 120;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
/** Space between segments, in % of the ring (≈ 3px, like StackedBar). */
const GAP = 1;

/** Ring of proportional segments (composition), with optional center content. */
export function DonutChart({
  segments,
  label,
  className,
  children,
}: {
  segments: DonutSegment[];
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  const gap = segments.filter((s) => s.share > 0).length > 1 ? GAP : 0;
  // Where each segment starts around the ring, in %.
  const starts = segments.map((_, i) =>
    segments.slice(0, i).reduce((sum, s) => sum + s.share * 100, 0),
  );

  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative aspect-square w-full max-w-40", className)}
    >
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="size-full -rotate-90"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-panel"
        />
        {segments.map((s, i) => {
          const length = Math.max(s.share * 100 - gap, 0);
          return (
            <circle
              key={s.key}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              pathLength={100}
              strokeDasharray={`${length} ${100 - length}`}
              strokeDashoffset={-starts[i]}
              className={cn(
                "transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out",
                s.className,
              )}
            />
          );
        })}
      </svg>

      {children && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {children}
        </div>
      )}
    </div>
  );
}
