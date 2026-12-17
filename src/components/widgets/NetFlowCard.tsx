import { Shuffle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/formats";

type Props = {
  net: number;
  /** Budget minus spending, spread over the days left; the whole remainder once the cycle is over. */
  safeDailySpend: number;
  daysLeft: number;
  /** Today is past the end of the cycle. */
  ended: boolean;
  className: string;
};

export function NetFlowCard({
  net,
  safeDailySpend,
  daysLeft,
  ended,
  className,
}: Props) {
  return (
    <Card className={cn("bg-rail text-white", className)}>
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rail-line">
          <Shuffle
            className="text-white"
            size={18}
          />
        </div>
        <h2 className="font-bold">Net Flow</h2>
      </div>

      <p
        className={cn(
          "tabular-nums text-4xl font-extrabold tracking-[-0.03em] leading-[1.05]",
          net >= 0 ? "text-positive" : "text-warning",
        )}
      >
        {formatRupiah(net, { signed: true })}
      </p>

      <hr className="border-rail-line" />

      <div className="flex flex-col gap-1">
        <span className="text-xs text-rail-muted">
          {ended ? "Budget left" : "Safe daily limit"}
        </span>
        <p
          className={cn(
            "tabular-nums text-xl font-bold",
            safeDailySpend < 0 && "text-warning",
          )}
        >
          {formatRupiah(safeDailySpend)}
        </p>
        <span className="text-xs text-rail-muted">
          {ended
            ? "this cycle has ended"
            : daysLeft > 0
              ? `remaining budget ÷ ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`
              : "last day of the cycle"}
        </span>
      </div>
    </Card>
  );
}
