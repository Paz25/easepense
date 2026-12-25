import { Suspense } from "react";
import { connection } from "next/server";
import { Plus } from "lucide-react";
import { PanelLink } from "@/components/ui/PanelLink";
import { CategoryList } from "@/components/wallets/CategoryList";
import { CategoryPanelFromUrl } from "@/components/wallets/CategoryPanel";
import { WalletCard } from "@/components/wallets/WalletCard";
import { WalletPanelFromUrl } from "@/components/wallets/WalletPanel";
import { cn } from "@/lib/cn";
import { listCategorySummaries } from "@/lib/data/categories";
import { listWalletSummaries } from "@/lib/data/wallets";
import { formatRupiah } from "@/lib/formats";

/**
 * Wallets, then the user's categories (this page manages both). Wallet panel:
 * `?new=1` / `?edit=<id>`; category panel: `?newCategory=<type>` /
 * `?editCategory=<id>`. Both are read in the browser by their `…FromUrl`.
 */
export default function WalletsPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title font-extrabold">Wallets &amp; Categories</h1>
        <PanelLink
          href="/wallets?new=1"
          className="focus-ring flex h-12 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-black transition-colors hover:bg-accent-hover"
        >
          <Plus size={18} />
          Add wallet
        </PanelLink>
      </header>

      <Suspense fallback={<WalletsFallback />}>
        <WalletsContent />
      </Suspense>
    </div>
  );
}

async function WalletsContent() {
  // Balances change with every transaction: always read fresh data.
  await connection();

  const [wallets, categories] = await Promise.all([
    listWalletSummaries(),
    listCategorySummaries(),
  ]);
  const total = wallets.reduce((sum, w) => sum + w.balance, 0);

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

      <CategoryList categories={categories} />

      <WalletPanelFromUrl
        wallets={wallets}
        returnTo="/wallets"
      />
      <CategoryPanelFromUrl
        categories={categories}
        returnTo="/wallets"
      />
    </>
  );
}

/** Same blocks as `WalletsContent`: total card, wallet rows, categories. */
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

      {/* Like `CategoryList`: heading, then per type a header (label + Add)
          and its rows; fewer rows than the defaults, just enough to fill. */}
      <div className="flex flex-col gap-4">
        <div className="h-7 w-36 animate-pulse rounded-full bg-subtle" />
        {[6, 3].map((rows, group) => (
          <div
            key={group}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2 px-4">
              <div className="h-5 w-16 animate-pulse rounded-full bg-subtle" />
              <div className="h-9 w-20 animate-pulse rounded-full bg-subtle" />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: rows }, (_, i) => (
                <div
                  key={i}
                  className="h-[72px] animate-pulse rounded-3xl bg-subtle"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
