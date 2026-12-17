import { cn } from "@/lib/cn";

type ProgressBarProps = {
  /** 0–100; values above 100 are drawn as full. */
  value: number;
  /** Extra marker position, 0–100 (e.g. time elapsed in the cycle). */
  marker?: number;
  label: string;
  fillClassName?: string;
  trackClassName?: string;
  className?: string;
};

export function ProgressBar({
  value,
  marker,
  label,
  fillClassName = "bg-ink",
  trackClassName = "bg-subtle",
  className,
}: ProgressBarProps) {
  const clamp = (n: number) => Math.min(100, Math.max(0, n));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamp(value))}
      className={cn(
        "relative h-2.5 overflow-hidden rounded-full",
        trackClassName,
        className,
      )}
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0 rounded-full transition-[width] duration-500",
          fillClassName,
        )}
        style={{ width: `${clamp(value)}%` }}
      />
      {marker !== undefined && (
        <div
          className="absolute inset-y-0 w-0.5 bg-ink/50"
          style={{ left: `${clamp(marker)}%` }}
        />
      )}
    </div>
  );
}
