import { Suspense } from "react";
import { connection } from "next/server";
import DateFilter from "@/components/dashboard/DateFilter";
import { FilterSelect } from "@/components/ui/FilterSelect";
import type { Period } from "@/types/cycle";
import {
  addDays,
  daysElapsed,
  getPeriod,
  periodLength,
  todayIn,
  periodFromParams,
} from "@/lib/cycle";
import { dailySpending, summarize } from "@/lib/summary";
import { CYCLE_RULE, TIME_ZONE } from "@/lib/settings";
import { getSavedPeriod } from "@/lib/data/settings";
import { listTransactions } from "@/lib/data/transactions";
import { listWallets, listWalletSummaries } from "@/lib/data/wallets";
import { ExpenseSummaryCard } from "@/components/widgets/ExpenseSummaryCard";
import { IncomeSummaryCard } from "@/components/widgets/IncomeSummaryCard";
import {
  NetFlowCard,
  type NetFlowDetail,
} from "@/components/widgets/NetFlowCard";
import { DailyExpenseTimeline } from "@/components/widgets/DailyExpenseTimeline";
import { CategoryBreakdownCard } from "@/components/widgets/CategoryBreakdownCard";
import { ExpenseGroupCard } from "@/components/widgets/ExpenseGroupCard";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

export default function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return <DashboardView searchParams={searchParams} />;
}

async function Today() {
  await connection();
  return (
    <p className="text-sm text-muted">{dateFormatter.format(new Date())}</p>
  );
}

async function PeriodFilter({ searchParams }: { searchParams: SearchParams }) {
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

/** "All wallets" or one wallet; writes `?wallet=<id>` into the URL. */
async function WalletFilter({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const wallets = await listWallets();
  return (
    <FilterSelect
      param="wallet"
      label="Show wallet"
      allLabel="All wallets"
      // An unknown id (e.g. a deleted wallet) shows "All wallets".
      value={wallets.find((w) => w.id === params.wallet)?.id}
      options={wallets.map((w) => ({ value: w.id, label: w.name }))}
      // Header control size; full width on phones like the date filter.
      className="h-12 w-full font-semibold sm:w-auto"
    />
  );
}

async function DashboardWidgets({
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

  const walletParam =
    typeof params.wallet === "string" ? params.wallet : undefined;
  // Everything dated after the period (up to any future date): undoing it from
  // today's balance gives the balance at the period's end.
  const afterPeriod: Period = {
    startDate: addDays(period.endDate, 1),
    endDate: "9999-12-31",
  };
  // One round trip: the lists are filtered by the URL's wallet before we know
  // that wallet exists.
  const [wallets, filtered, filteredAfter] = await Promise.all([
    listWalletSummaries(),
    listTransactions(period, { walletId: walletParam }),
    listTransactions(afterPeriod, { walletId: walletParam }),
  ]);
  // The selected wallet, with its current balance; undefined = all wallets
  // (also for an unknown id, so a stale link falls back to everything; only
  // that rare case costs extra queries).
  const wallet = wallets.find((w) => w.id === walletParam);
  const staleWallet = walletParam !== undefined && !wallet;
  const transactions = staleWallet ? await listTransactions(period) : filtered;
  const later = staleWallet
    ? await listTransactions(afterPeriod)
    : filteredAfter;
  const {
    income,
    spent,
    transferIn,
    transferOut,
    incomeByCategory,
    expenseByCategory,
    expenseByGroup,
  } = summarize(transactions, wallet?.id);
  // How much the balance changed over the period. For one wallet, transfers
  // from or to the user's other wallets count too, as in `wallet_summaries`.
  const net = income - spent + transferIn - transferOut;

  // Average over the days that had spending, not every day of the period.
  const spendingDays = new Set(
    transactions.filter((t) => t.type === "expense").map((t) => t.date),
  ).size;
  const averagePerDay = spendingDays > 0 ? spent / spendingDays : 0;

  // Money in the selected wallet, or in all of them, as of today. Balances
  // count every transaction up to now, so they don't follow the period.
  const balance = wallet
    ? wallet.balance
    : wallets.reduce((sum, w) => sum + w.balance, 0);

  // What the spending is measured against: the money there was to spend in
  // the period, i.e. the balance at its start plus everything that came in.
  // Worked backwards from today's balance: undo what happened after the
  // period, then add back what left during it.
  const afterSums = summarize(later, wallet?.id);
  const balanceAtEnd =
    balance -
    (afterSums.income -
      afterSums.spent +
      afterSums.transferIn -
      afterSums.transferOut);
  const available = balanceAtEnd + spent + transferOut;

  // Daily budget: the balance (selected wallet, or all of them) spread over
  // the period's remaining days, today included. Only for the period
  // containing today; a past or future period has no "remaining days" to plan.
  const includesToday = period.startDate <= today && today <= period.endDate;
  const daysLeft = periodLength(period) - daysElapsed(period, today) + 1;
  const dailyBudget = includesToday
    ? { amount: balance / daysLeft, days: daysLeft }
    : undefined;

  const detail: NetFlowDetail = {
    label: wallet ? "Current balance" : "Total balance",
    amount: balance,
    caption: wallet
      ? `as of today, in ${wallet.name}`
      : `as of today, across ${wallets.length} ${wallets.length === 1 ? "wallet" : "wallets"}`,
  };

  return (
    <>
      <ExpenseSummaryCard
        className="col-span-12 md:col-span-6 xl:col-span-5"
        spent={spent}
        available={available}
        availableLabel={wallet ? `in ${wallet.name}` : "across all wallets"}
        averagePerDay={averagePerDay}
        spendingDays={spendingDays}
        dailyBudget={dailyBudget}
        transferOut={wallet ? transferOut : undefined}
      />

      <IncomeSummaryCard
        className="col-span-12 md:col-span-6 xl:col-span-4"
        income={income}
        incomeByCategory={incomeByCategory}
        transferIn={wallet ? transferIn : undefined}
      />

      <NetFlowCard
        className="col-span-12 xl:col-span-3"
        net={net}
        detail={detail}
      />

      <DailyExpenseTimeline
        className="col-span-12 md:col-span-8"
        points={dailySpending(transactions, period)}
        today={today}
        avgDaily={averagePerDay}
        income={income}
      />

      <ExpenseGroupCard
        className="col-span-12 md:col-span-4"
        spent={spent}
        expenseByGroup={expenseByGroup}
      />

      <CategoryBreakdownCard
        className="col-span-12"
        expenseByCategory={expenseByCategory}
        incomeByCategory={incomeByCategory}
      />
    </>
  );
}

/** One block per widget, with the same grid spans as `DashboardWidgets`. */
const WIDGET_SPANS = [
  "col-span-12 md:col-span-6 xl:col-span-5", // Expenses
  "col-span-12 md:col-span-6 xl:col-span-4", // Money in
  "col-span-12 xl:col-span-3", // Net flow
  "col-span-12 md:col-span-8", // Daily expense timeline
  "col-span-12 md:col-span-4", // Expense groups
  "col-span-12", // By category
];

function WidgetsFallback() {
  return (
    <>
      {WIDGET_SPANS.map((span) => (
        <div
          key={span}
          className={`${span} min-h-[250px] animate-pulse rounded-card bg-subtle`}
        />
      ))}
    </>
  );
}

function DashboardView({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <header
        id="dashboardHeader"
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-col">
          <h1 className="text-title font-extrabold">Dashboard</h1>
          <Suspense
            fallback={
              <p className="h-5 w-56 animate-pulse rounded-full bg-subtle" />
            }
          >
            <Today />
          </Suspense>
        </div>
        {/* Phones: each control on its own full-width row. */}
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Suspense
            fallback={
              <div className="h-12 w-full animate-pulse rounded-full bg-subtle sm:w-40" />
            }
          >
            <WalletFilter searchParams={searchParams} />
          </Suspense>
          <Suspense
            fallback={
              <div className="h-12 w-full animate-pulse rounded-full bg-subtle sm:w-93" />
            }
          >
            <PeriodFilter searchParams={searchParams} />
          </Suspense>
        </div>
      </header>

      <div
        id="dashboardContent"
        className="grid grid-cols-12 gap-4"
      >
        <Suspense fallback={<WidgetsFallback />}>
          <DashboardWidgets searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
