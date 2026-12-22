import { Shuffle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/formats";

/** The figure under the divider, e.g. the safe daily limit or a balance. */
export type NetFlowDetail = {
  label: string;
  amount: number;
  /** Explains how `amount` was worked out. */
  caption: string;
};

type Props = {
  /**
   * Income minus expenses in the period; for one wallet, plus transfers in
   * and minus transfers out (across all wallets they cancel out).
   */
  net: number;
  detail: NetFlowDetail;
  className: string;
};

export function NetFlowCard({ net, detail, className }: Props) {
  return (
    <Card
      icon={Shuffle}
      title="Net Flow"
      className={cn("bg-rail text-white", className)}
      iconClassName="text-white"
      tileClassName="bg-rail-line"
    >
      <p
        className={cn(
          "tabular-nums text-hero font-extrabold",
          net >= 0 ? "text-positive" : "text-warning",
        )}
      >
        {formatRupiah(net, { signed: true })}
      </p>

      <hr className="border-rail-line" />

      <div className="flex flex-col gap-1">
        <span className="text-xs text-rail-muted">{detail.label}</span>
        <p
          className={cn(
            "tabular-nums text-xl font-bold",
            detail.amount < 0 && "text-warning",
          )}
        >
          {formatRupiah(detail.amount)}
        </p>
        <span className="text-xs text-rail-muted">{detail.caption}</span>
      </div>
    </Card>
  );
}
