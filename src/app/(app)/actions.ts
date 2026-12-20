"use server";

import { isISODate } from "@/lib/cycle";
import { savePeriod } from "@/lib/data/settings";
import type { Period } from "@/types/cycle";

/**
 * Remembers the range picked in the date filter (dashboard and transactions
 * share it). No revalidation: the page already shows this range via the URL.
 */
export async function rememberPeriod(period: Period): Promise<void> {
  const { startDate, endDate } = period;
  if (!isISODate(startDate) || !isISODate(endDate) || startDate > endDate) {
    return;
  }
  await savePeriod({ startDate, endDate });
}
