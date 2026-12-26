import { Suspense } from "react";
import { connection } from "next/server";
import DateFilter from "@/components/dashboard/DateFilter";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { TransactionPanelFromUrl } from "@/components/transactions/TransactionPanel";
import { TransactionsView } from "@/components/transactions/TransactionsView";
import { TypeFilter } from "@/components/transactions/TypeFilter";
import { getPeriod, periodFromParams, timeIn, todayIn } from "@/lib/cycle";
import { listCategories } from "@/lib/data/categories";
import { getTransaction, listTransactions } from "@/lib/data/transactions";
import { listWallets } from "@/lib/data/wallets";
import { CYCLE_RULE, TIME_ZONE } from "@/lib/settings";
import { getSavedPeriod } from "@/lib/data/settings";
import { TRANSACTION_TYPES } from "@/types/transaction";

type Params = Record<string, string | string[] | undefined>;
type SearchParams = Promise<Params>;

/**
 * `/transactions` with the period (`from`/`to`) and filters (`type`, `wallet`,
 * `category`) kept, plus `extra` params. `?new=1` opens the panel empty,
 * `?edit=<id>` opens it on that transaction.
 */
function transactionsHref(params: Params, extra: Record<string, string> = {}) {
  const query = new URLSearchParams();
  for (const key of ["from", "to", "type", "wallet", "category"]) {
    const value = params[key];
    if (typeof value === "string") query.set(key, value);
  }
  for (const [key, value] of Object.entries(extra)) query.set(key, value);
  const qs = query.toString();
  return qs ? `/transactions?${qs}` : "/transactions";
}

export default function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    // Room to scroll the last rows above the floating QuickAdd bar
    // (two rows tall up to `xl`, one from `xl`).
    <div className="flex flex-col gap-6 pb-32 xl:pb-24">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title font-extrabold">Transactions</h1>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Suspense
            fallback={
              <div className="h-12 w-full animate-pulse rounded-full bg-subtle sm:w-93" />
            }
          >
            <HeaderControls searchParams={searchParams} />
          </Suspense>
        </div>
      </header>

      <Suspense fallback={<ListFallback />}>
        <TransactionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function HeaderControls({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  await connection();
  const today = todayIn(TIME_ZONE);

  return (
    <DateFilter
      rule={CYCLE_RULE}
      period={
        periodFromParams(params) ??
        (await getSavedPeriod()) ??
        getPeriod(CYCLE_RULE, today)
      }
      current={getPeriod(CYCLE_RULE, today)}
    />
  );
}

async function TransactionsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  await connection();

  const today = todayIn(TIME_ZONE);
  // URL range, else the range last picked (saved), else today's period.
  const period =
    periodFromParams(params) ??
    (await getSavedPeriod()) ??
    getPeriod(CYCLE_RULE, today);
  const editId = typeof params.edit === "string" ? params.edit : undefined;
  // Each filter: an unknown or missing param → undefined → no filtering.
  const type = TRANSACTION_TYPES.find((t) => t === params.type);
  const walletParam =
    typeof params.wallet === "string" ? params.wallet : undefined;
  const categoryParam =
    typeof params.category === "string" ? params.category : undefined;

  // One round trip: the list is filtered by the URL's wallet and category
  // before we know they exist.
  // `linked`: only matters on a direct visit to `?edit=<id>`; clicks on a row
  // open the panel in the browser without coming back here.
  const [wallets, allCategories, filtered, linked] = await Promise.all([
    listWallets(),
    listCategories(),
    listTransactions(period, {
      type,
      walletId: walletParam,
      categoryId: categoryParam,
    }),
    editId ? getTransaction(editId) : undefined,
  ]);
  // Categories that fit the chosen type (transfers have none); all for "All".
  const categories = allCategories.filter((c) =>
    type ? c.type === type : true,
  );
  const walletId = wallets.find((w) => w.id === walletParam)?.id;
  const categoryId = categories.find((c) => c.id === categoryParam)?.id;
  // An unknown wallet or category (e.g. deleted, or an old name-based link)
  // drops that filter; only that rare stale link costs a second query.
  const transactions =
    (walletParam && !walletId) || (categoryParam && !categoryId)
      ? await listTransactions(period, { type, walletId, categoryId })
      : filtered;
  // With "All" types, a name used by both (e.g. "Account Transfer") would
  // show twice in the filter; those get their type added.
  const nameCount = new Map<string, number>();
  for (const c of categories) {
    nameCount.set(c.name, (nameCount.get(c.name) ?? 0) + 1);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TypeFilter
          active={type}
          // Switching type drops the category: the lists differ per type.
          href={(value) =>
            transactionsHref({ ...params, type: value, category: undefined })
          }
        />
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            param="wallet"
            label="Filter by wallet"
            allLabel="All wallets"
            value={walletId}
            options={wallets.map((w) => ({ value: w.id, label: w.name }))}
          />
          {categories.length > 0 && (
            <FilterSelect
              param="category"
              label="Filter by category"
              // Last control in the row: open towards the left.
              align="end"
              allLabel="All categories"
              value={categoryId}
              options={categories.map((c) => ({
                value: c.id,
                label:
                  (nameCount.get(c.name) ?? 0) > 1
                    ? `${c.name} (${c.type})`
                    : c.name,
                icon: (
                  <CategoryIcon
                    category={c}
                    small
                  />
                ),
              }))}
            />
          )}
        </div>
      </div>
      <TransactionsView
        transactions={transactions}
        wallets={wallets}
        categories={allCategories}
        period={period}
        filter={{ type, walletId, categoryId }}
        listHref={transactionsHref(params)}
        detailsHref={transactionsHref(params, { new: "1" })}
      />
      <TransactionPanelFromUrl
        transactions={transactions}
        linked={linked}
        wallets={wallets}
        categories={allCategories}
        now={{ date: today, time: timeIn(TIME_ZONE) }}
        returnTo={transactionsHref(params)}
      />
    </>
  );
}

/**
 * Same blocks as `TransactionsContent`: the filter row (type chips, wallet
 * and category dropdowns), then day groups with a header and rows.
 */
function ListFallback() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {/* All, Expense, Income, Transfer */}
          {["w-14", "w-24", "w-20", "w-24"].map((width, i) => (
            <div
              key={i}
              className={`h-9 ${width} animate-pulse rounded-full bg-subtle`}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-9 w-32 animate-pulse rounded-full bg-subtle" />
          <div className="h-9 w-40 animate-pulse rounded-full bg-subtle" />
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {[3, 2].map((rows, day) => (
          <div
            key={day}
            className="flex flex-col gap-2"
          >
            <div className="mx-4 h-5 w-32 animate-pulse rounded-full bg-subtle" />
            {Array.from({ length: rows }, (_, i) => (
              <div
                key={i}
                className="h-[72px] animate-pulse rounded-3xl bg-subtle"
              />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
