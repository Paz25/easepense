import { Shuffle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/formats";

type Props = {
  summary: { net: number; safeDailySpend: number };
  cycle: { daysLeft: number };
  className: string;
};

export function NetFlowCard({ summary, cycle, className }: Props) {
  return (
    <Card
      title="Net Flow"
      icon={Shuffle}
      iconClassName="text-rail"
      className={cn("bg-rail text-white", className)}
    >
      <p
        className={cn(
          "tabular-nums text-4xl font-extrabold tracking-[-0.03em] leading-[1.05]",
          summary.net >= 0 ? "text-positive" : "text-warning",
        )}
      >
        {formatRupiah(summary.net, { signed: true })}
      </p>

      <hr className="border-rail-line" />

      <div className="flex flex-col gap-1">
        <span className="text-xs text-rail-muted">Safe daily limit</span>
        <p className="tabular-nums text-xl font-bold">
          {formatRupiah(summary.safeDailySpend)}
        </p>
        <span className="text-xs text-rail-muted">
          {cycle.daysLeft > 0
            ? `remaining budget ÷ ${cycle.daysLeft} ${cycle.daysLeft === 1 ? "day" : "days"} left`
            : "last day of the cycle"}
        </span>
      </div>
    </Card>
  );
}
