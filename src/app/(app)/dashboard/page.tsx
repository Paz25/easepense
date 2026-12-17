import { Suspense } from "react";
import { connection } from "next/server";
import DateFilter from "@/components/dashboard/DateFilter";
import {
  daysElapsed,
  getPeriod,
  isISODate,
  periodBudget,
  periodLength,
  todayIn,
} from "@/lib/cycle";
import { dailySpending, summarize } from "@/lib/summary";
import { getMockTransaction } from "@/lib/mock/transaction";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ExpenseSummaryCard } from "@/components/widgets/ExpenseSummaryCard";
import { IncomeSummaryCard } from "@/components/widgets/IncomeSummaryCard";
import { NetFlowCard } from "@/components/widgets/NetFlowCard";
import { DailyExpenseTimeline } from "@/components/widgets/DailyExpenseTimeline";
import { CategoryBreakdownCard } from "@/components/widgets/CategoryBreakdownCard";
import { ExpenseGroupCard } from "@/components/widgets/ExpenseGroupCard";
import type { CycleRule, ISODate, Period } from "@/types/cycle";

const TIME_ZONE = "Asia/Jakarta";
// TODO: read from user settings once they exist.
const CYCLE_RULE: CycleRule = { startDay: 1, split: "month" };
const MONTHLY_BUDGET = 4_000_000;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The period in `?from=&to=`, or today's period when missing or invalid. */
function resolvePeriod(
  { from, to }: Awaited<SearchParams>,
  today: ISODate,
): Period {
  if (
    typeof from === "string" &&
    typeof to === "string" &&
    isISODate(from) &&
    isISODate(to) &&
    from <= to
  ) {
    return { startDate: from, endDate: to };
  }
  return getPeriod(CYCLE_RULE, today);
}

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
      period={resolvePeriod(params, today)}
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
  const period = resolvePeriod(params, today);

  const transactions = getMockTransaction(period);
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
        <div className="flex items-center flex-wrap-reverse gap-2">
          <Suspense
            fallback={
              <div className="w-65 h-12 animate-pulse rounded-full bg-subtle" />
            }
          >
            <PeriodFilter searchParams={searchParams} />
          </Suspense>
          <ThemeToggle />
          <button
            type="button"
            className="flex items-center gap-2 h-12 pl-1 pr-4 rounded-full bg-subtle hover:bg-subtle-hover transition-colors cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="flex items-center justify-center size-8 rounded-full bg-fg text-panel   text-sm font-semibold"
            >
              P
            </span>
            <span className="text-sm font-semibold">Pasha</span>
          </button>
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
