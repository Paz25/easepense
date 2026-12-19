import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Plus } from "lucide-react";
import { WalletCard } from "@/components/wallets/WalletCard";
import { WalletPanel } from "@/components/wallets/WalletPanel";
import { cn } from "@/lib/cn";
import { listWalletSummaries } from "@/lib/data/wallets";
import { formatRupiah } from "@/lib/formats";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** `?new=1` opens the panel empty, `?edit=<id>` opens it on that wallet. */
export default function WalletsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title font-extrabold">Wallets</h1>
        <Link
          href="/wallets?new=1"
          scroll={false}
          className="focus-ring flex h-12 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-black transition-colors hover:bg-accent-hover"
        >
          <Plus size={18} />
          Add wallet
        </Link>
      </header>

      <Suspense fallback={<WalletsFallback />}>
        <WalletsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WalletsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  // Balances change with every transaction: always read fresh data.
  await connection();

  const wallets = await listWalletSummaries();
  const total = wallets.reduce((sum, w) => sum + w.balance, 0);
  const editing = wallets.find((w) => w.id === params.edit);
  const panelOpen = params.new !== undefined || editing !== undefined;

  return (
    <>
      <section className="flex flex-col gap-2 rounded-card bg-rail p-6 text-white">
        <h2 className="text-xs text-rail-muted">Total balance</h2>
        <p
          className={cn(
            "text-hero font-extrabold tabular-nums",
            total >= 0 ? "text-positive" : "text-warning",
          )}
        >
          {formatRupiah(total)}
        </p>
        <p className="text-xs text-rail-muted">
          Across {wallets.length} {wallets.length === 1 ? "wallet" : "wallets"}
        </p>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {wallets.map((w) => (
          <WalletCard
            key={w.id}
            wallet={w}
            editHref={`/wallets?edit=${encodeURIComponent(w.id)}`}
          />
        ))}
      </ul>

      {panelOpen && (
        <WalletPanel
          key={editing?.id ?? "new"}
          wallet={editing}
          returnTo="/wallets"
        />
      )}
    </>
  );
}

function WalletsFallback() {
  return (
    <>
      <div className="h-[134px] animate-pulse rounded-card bg-subtle" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className="h-[72px] animate-pulse rounded-3xl bg-subtle"
          />
        ))}
      </div>
    </>
  );
}
