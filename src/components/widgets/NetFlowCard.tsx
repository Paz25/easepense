import { Shuffle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { InfoPopover } from "@/components/ui/InfoPopover";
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
      info={
        <InfoPopover
          label="How net flow and balance are calculated"
          className="text-rail-muted hover:bg-rail-active focus-ring-rail"
          panelWidth="w-100"
        >
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold">Net flow</p>
              <p className="text-muted">
                Money in - money out. For one wallet, transfers counts as in and
                out transaction. Across all wallets, transfers cancel out.
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold">Balance</p>
              <p className="text-muted">
                Opening balance + income + expense + transfer. <br />
                It doesn&apos;t follow the date filter.
              </p>
            </div>
          </div>
        </InfoPopover>
      }
    >
      {/* Two equal halves (flex-1 each) with the divider between, each
          figure centred in its half: the card is stretched to its grid row's
          height, so the space spreads out instead of piling up at the bottom. */}
      <div className="flex flex-1 flex-col justify-center">
        <p
          className={cn(
            "tabular-nums text-hero font-extrabold",
            net >= 0 ? "text-positive" : "text-warning",
          )}
        >
          {formatRupiah(net, { signed: true })}
        </p>
      </div>

      <hr className="border-rail-line" />

      <div className="flex flex-1 flex-col justify-center gap-1">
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
