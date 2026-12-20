import Link from "next/link";
import { Pencil, Wallet as WalletIcon } from "lucide-react";
import { PanelLink } from "@/components/ui/PanelLink";
import { formatRupiah } from "@/lib/formats";
import type { WalletSummary } from "@/types/wallet";

type Props = {
  wallet: WalletSummary;
  /** Opens the edit panel for this wallet. */
  editHref: string;
};

/**
 * One wallet: name, transaction count and current balance. The whole card
 * opens the wallet's transactions; the pencil opens the edit panel.
 */
export function WalletCard({ wallet: w, editHref }: Props) {
  return (
    <li className="relative flex items-center gap-3 rounded-3xl bg-subtle p-4 transition-colors hover:bg-subtle-hover">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-panel"
      >
        <WalletIcon size={18} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {/* Stretched link: its ::after covers the whole card, so the card is
            clickable without wrapping it in a link (a link can't contain the
            edit link). */}
        <Link
          href={`/transactions?wallet=${encodeURIComponent(w.id)}`}
          className="focus-ring truncate rounded-full font-semibold after:absolute after:inset-0 after:rounded-3xl"
        >
          {w.name}
        </Link>
        <span className="text-xs text-muted">
          {w.transactionCount}{" "}
          {w.transactionCount === 1 ? "transaction" : "transactions"}
        </span>
      </div>

      <span className="shrink-0 text-sm font-bold tabular-nums">
        {formatRupiah(w.balance)}
      </span>

      {/* `relative z-10` lifts it above the stretched link. */}
      <PanelLink
        href={editHref}
        aria-label={`Edit ${w.name}`}
        className="focus-ring relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-panel"
      >
        <Pencil size={18} />
      </PanelLink>
    </li>
  );
}
