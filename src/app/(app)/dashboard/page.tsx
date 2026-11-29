import { Suspense } from "react";
import { connection } from "next/server";
import { Search } from "lucide-react";
import DateFilter from "@/components/dashboard/DateFilter";
import { getCycleMonth, todayIn } from "@/lib/cycle";
import { ExpenseSummaryCard } from "@/components/dashboard/ExpenseSummaryCard";
import { IncomeSummaryCard } from "@/components/dashboard/IncomeSummaryCard";
import { NetFlowCard } from "@/components/dashboard/NetFlowCard";

const TIME_ZONE = "Asia/Jakarta";
// TODO: read from user settings once they exist.
const CYCLE_START_DAY = 1;

// Dummy
const spent = 3_240_000;
const budget = 4_000_000;
const daysElapsed = 26;
const daysInCycle = 30;
const income = 2_825_000;
const incomeSummary = {
  incomeByCategory: [
    { category: "Salary", amount: 2_000_000 },
    { category: "Freelance", amount: 500_000 },
    { category: "Other", amount: 325_000 },
  ].map((c) => ({ ...c, share: c.amount / income })),
};
const cycle = { daysLeft: daysInCycle - daysElapsed };
const netFlowSummary = {
  net: income - spent,
  safeDailySpend: (budget - spent) / cycle.daysLeft,
};

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

export default function DashboardPage() {
  return <DashboardView />;
}

async function Today() {
  await connection();
  return (
    <p className="text-sm text-muted">{dateFormatter.format(new Date())}</p>
  );
}

async function CurrentDateFilter() {
  await connection();
  const current = getCycleMonth(todayIn(TIME_ZONE), CYCLE_START_DAY);
  return (
    <DateFilter
      current={current}
      startDay={CYCLE_START_DAY}
    />
  );
}

function DashboardView() {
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
        <div className="flex items-center gap-2">
          <Suspense
            fallback={
              <div className="w-65 h-12 animate-pulse rounded-full bg-subtle" />
            }
          >
            <CurrentDateFilter />
          </Suspense>
            <button
            type="button"
            className="flex items-center gap-2 h-12 pl-1 pr-4 rounded-full bg-subtle hover:bg-subtle-hover transition-colors cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="flex items-center justify-center size-8 rounded-full bg-rail text-white text-sm font-semibold"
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
        {/* Expense card */}
        <ExpenseSummaryCard
          className="col-span-12 md:col-span-6 xl:col-span-5"
          spent={spent}
          budget={budget}
          daysElapsed={daysElapsed}
          daysInCycle={daysInCycle}
        />

        <IncomeSummaryCard
          className="col-span-12 md:col-span-6 xl:col-span-4"
          summary={incomeSummary}
          spent={spent}
          budget={budget}
          daysElapsed={daysElapsed}
          daysInCycle={daysInCycle}
        />

        <NetFlowCard
          className="col-span-12 md:col-span-6 xl:col-span-3"
          summary={netFlowSummary}
          cycle={cycle}
        />
      </div>
    </div>
  );
}
