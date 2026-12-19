import { Suspense } from "react";
import { connection } from "next/server";
import DateFilter from "@/components/dashboard/DateFilter";
import {
  daysElapsed,
  getPeriod,
  periodBudget,
  periodLength,
  todayIn,
  resolvePeriod,
} from "@/lib/cycle";
import { dailySpending, summarize } from "@/lib/summary";
import { CYCLE_RULE, TIME_ZONE } from "@/lib/settings";
import { listTransactions } from "@/lib/data/transactions";
import { ExpenseSummaryCard } from "@/components/widgets/ExpenseSummaryCard";
import { IncomeSummaryCard } from "@/components/widgets/IncomeSummaryCard";
import { NetFlowCard } from "@/components/widgets/NetFlowCard";
import { DailyExpenseTimeline } from "@/components/widgets/DailyExpenseTimeline";
import { CategoryBreakdownCard } from "@/components/widgets/CategoryBreakdownCard";
import { ExpenseGroupCard } from "@/components/widgets/ExpenseGroupCard";

// TODO: read from user settings once they exist.
const MONTHLY_BUDGET = 4_000_000;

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
      period={resolvePeriod(CYCLE_RULE, params, today)}
      current={getPeriod(CYCLE_RULE, today)}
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
  const period = resolvePeriod(CYCLE_RULE, params, today);

  const transactions = await listTransactions(period);
  const { income, spent, incomeByCategory, expenseByCategory, expenseByGroup } =
    summarize(transactions);
  const budget = periodBudget(CYCLE_RULE, period, MONTHLY_BUDGET);
  const daysInCycle = periodLength(period);
  const elapsed = daysElapsed(period, today);
  const daysLeft = daysInCycle - elapsed;
  const net = income - spent;
  // On the last day (or after), whatever is left can be spent today.
  const safeDailySpend =
    daysLeft > 0 ? (budget - spent) / daysLeft + 1 : budget - spent;

  return (
    <>
      <ExpenseSummaryCard
        className="col-span-12 md:col-span-6 xl:col-span-5"
        spent={spent}
        budget={budget}
        daysElapsed={elapsed}
        daysInCycle={daysInCycle}
      />

      <IncomeSummaryCard
        className="col-span-12 md:col-span-6 xl:col-span-4"
        income={income}
        incomeByCategory={incomeByCategory}
      />

      <NetFlowCard
        className="col-span-12 xl:col-span-3"
        net={net}
        safeDailySpend={safeDailySpend}
        daysLeft={daysLeft}
        ended={today > period.endDate}
      />

      <DailyExpenseTimeline
        className="col-span-12 md:col-span-8"
        points={dailySpending(transactions, period)}
        today={today}
        avgDaily={elapsed > 0 ? spent / elapsed : 0}
        budget={budget}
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

function WidgetsFallback() {
  return (
    <>
      <div className="col-span-12 md:col-span-6 xl:col-span-5 min-h-[250px] animate-pulse rounded-card bg-subtle" />
      <div className="col-span-12 md:col-span-6 xl:col-span-4 min-h-[250px] animate-pulse rounded-card bg-subtle" />
      <div className="col-span-12 xl:col-span-3 min-h-[250px] animate-pulse rounded-card bg-subtle" />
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
        <Suspense
          fallback={
            <div className="h-12 w-full animate-pulse rounded-full bg-subtle sm:w-93" />
          }
        >
          <PeriodFilter searchParams={searchParams} />
        </Suspense>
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
