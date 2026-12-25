import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { PanelLink } from "@/components/ui/PanelLink";
import { cn } from "@/lib/cn";
import { formatDateWithWeekday, formatRupiah } from "@/lib/formats";
import type { ISODate } from "@/types/cycle";
import type { Transaction } from "@/types/transaction";
import type { Wallet } from "@/types/wallet";

type Props = {
  /** Already sorted newest first. */
  transactions: Transaction[];
  wallets: Wallet[];
  editHref: (id: string) => string;
};

export function TransactionList({ transactions, wallets, editHref }: Props) {
  if (transactions.length === 0) {
    return (
      <p className="rounded-card bg-subtle p-6 text-center text-sm text-muted">
        No transactions in this period yet.
      </p>
    );
  }

  const walletName = new Map(wallets.map((w) => [w.id, w.name]));
  const days = new Map<ISODate, Transaction[]>();
  for (const t of transactions) {
    const day = days.get(t.date);
    if (day) day.push(t);
    else days.set(t.date, [t]);
  }

  return (
    <div className="flex flex-col gap-6">
      {[...days].map(([date, items]) => {
        const spent = items.reduce(
          (sum, t) => (t.type === "expense" ? sum + t.amount : sum),
          0,
        );

        return (
          <section
            key={date}
            className="flex flex-col gap-2"
          >
            <header className="flex items-center justify-between px-4 text-sm font-semibold text-muted">
              <h2>{formatDateWithWeekday(date)}</h2>
              {spent > 0 && (
                <span className="tabular-nums">
                  {formatRupiah(-spent)}
                </span>
              )}
            </header>

            <ul className="flex flex-col gap-2">
              {items.map((t) => (
                <li key={t.id}>
                  <PanelLink
                    href={editHref(t.id)}
                    className="focus-ring flex items-center gap-3 rounded-3xl bg-subtle p-4 transition-colors hover:bg-subtle-hover"
                  >
                    <CategoryIcon
                      category={t.type === "transfer" ? undefined : t.category}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate font-semibold">{t.name}</span>
                      <span className="truncate text-xs text-muted">
                        {t.time} ·{" "}
                        {t.type === "transfer"
                          ? `${walletName.get(t.fromWalletId)} → ${walletName.get(t.toWalletId)}`
                          : `${t.category.name} · ${walletName.get(t.walletId)}`}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 text-sm font-bold tabular-nums",
                        t.type === "expense" && "text-orange-strong",
                        t.type === "income" && "text-blue-strong",
                        t.type === "transfer" && "text-muted",
                      )}
                    >
                      {t.type === "expense"
                        ? formatRupiah(-t.amount)
                        : formatRupiah(t.amount, {
                            signed: t.type === "income",
                          })}
                    </span>
                  </PanelLink>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
