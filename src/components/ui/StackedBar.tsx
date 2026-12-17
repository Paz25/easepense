import { cn } from "@/lib/cn";

export type StackedSegment = {
  key: string;
  /** Share, 0–1. */
  share: number;
  className: string;
};

/** Horizontal bar of proportional segments (composition). */
export function StackedBar({
  segments,
  label,
  className,
}: {
  segments: StackedSegment[];
  label: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "flex h-2.5 gap-[3px] overflow-hidden rounded-full bg-panel",
        className,
      )}
    >
      {segments
        .filter((s) => s.share > 0)
        .map((s) => (
          <div
            key={s.key}
            className={s.className}
            style={{ width: `${s.share * 100}%` }}
          />
        ))}
    </div>
  );
}
