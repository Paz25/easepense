import { Suspense } from "react";
import { connection } from "next/server";
import DateFilter from "@/components/dashboard/DateFilter";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { FilterSelect } from "@/components/transactions/FilterSelect";
import { QuickAdd } from "@/components/transactions/QuickAdd";
import { TransactionList } from "@/components/transactions/TransactionList";
import { TransactionPanel } from "@/components/transactions/TransactionPanel";
import { TypeFilter } from "@/components/transactions/TypeFilter";
import { getPeriod, resolvePeriod, timeIn, todayIn } from "@/lib/cycle";
import { getTransaction, listTransactions } from "@/lib/data/transactions";
import { listWallets } from "@/lib/data/wallets";
import { CYCLE_RULE, TIME_ZONE } from "@/lib/settings";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TRANSACTION_TYPES,
  type ExpenseCategory,
  type IncomeCategory,
} from "@/types/transaction";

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
    // (two rows tall on phones, one from `sm`).
    <div className="flex flex-col gap-6 pb-32 sm:pb-24">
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
      period={resolvePeriod(CYCLE_RULE, params, today)}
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
  const period = resolvePeriod(CYCLE_RULE, params, today);
  const editId = typeof params.edit === "string" ? params.edit : undefined;
  // Each filter: an unknown or missing param → undefined → no filtering.
  const type = TRANSACTION_TYPES.find((t) => t === params.type);
  const wallets = await listWallets();
  const walletId = wallets.find((w) => w.id === params.wallet)?.id;
  // Categories that fit the chosen type; all of them (deduplicated) for "All".
  const categories: readonly (ExpenseCategory | IncomeCategory)[] =
    type === "income"
      ? INCOME_CATEGORIES
      : type === "expense"
        ? EXPENSE_CATEGORIES
        : type === "transfer"
          ? []
          : [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];
  const category = categories.find((c) => c === params.category);

  const [transactions, editing] = await Promise.all([
    listTransactions(period, { type, walletId, category }),
    editId ? getTransaction(editId) : undefined,
  ]);
  const panelOpen = params.new !== undefined || editing !== undefined;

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
              allLabel="All categories"
              value={category}
              options={categories.map((c) => ({
                value: c,
                label: c,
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
      <TransactionList
        transactions={transactions}
        wallets={wallets}
        editHref={(id) => transactionsHref(params, { edit: id })}
      />
      <QuickAdd
        wallets={wallets}
        detailsHref={transactionsHref(params, { new: "1" })}
      />
      {panelOpen && (
        <TransactionPanel
          key={editing?.id ?? "new"}
          transaction={editing}
          wallets={wallets}
          now={{ date: today, time: timeIn(TIME_ZONE) }}
          returnTo={transactionsHref(params)}
        />
      )}
    </>
  );
}

function ListFallback() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          className="h-[72px] animate-pulse rounded-3xl bg-subtle"
        />
      ))}
    </div>
  );
}
