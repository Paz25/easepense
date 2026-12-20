import { cache } from "react";
import type { Period } from "@/types/cycle";
import { createClient } from "@/lib/supabase";

/**
 * The range the user last picked in the date filter, if any. `cache` makes
 * every component of one page render share a single query.
 */
export const getSavedPeriod = cache(async (): Promise<Period | undefined> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("period_start, period_end")
    .maybeSingle();
  if (error) throw error;
  return data?.period_start && data.period_end
    ? { startDate: data.period_start, endDate: data.period_end }
    : undefined;
});

/**
 * Saves the picked range. Upsert: the first save creates the user's row
 * (`user_id` defaults to the session's user), later ones update it.
 */
export async function savePeriod(period: Period): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("user_settings").upsert({
    period_start: period.startDate,
    period_end: period.endDate,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
