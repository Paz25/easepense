import { cache } from "react";
import { cookies } from "next/headers";
import { isISODate } from "@/lib/cycle";
import type { Period } from "@/types/cycle";
import { createClient } from "@/lib/supabase";

/**
 * This device's copy of the saved range, as "<user id>|<start>|<end>". The
 * user id makes a cookie left by another account on this browser count as
 * missing. Reading it costs no database round trip, unlike the table.
 */
const PERIOD_COOKIE = "saved_period";

/**
 * The range the user last picked in the date filter on this device, if any:
 * the cookie, else (first visit on this device) the database copy. `cache`
 * makes every component of one page render share a single lookup.
 */
export const getSavedPeriod = cache(async (): Promise<Period | undefined> => {
  const supabase = await createClient();
  // getClaims checks the session token locally (signing keys are cached), so
  // this adds no round trip.
  const [{ data: auth }, cookieStore] = await Promise.all([
    supabase.auth.getClaims(),
    cookies(),
  ]);
  const [userId, startDate, endDate] =
    cookieStore.get(PERIOD_COOKIE)?.value.split("|") ?? [];
  if (
    userId &&
    userId === auth?.claims.sub &&
    isISODate(startDate) &&
    isISODate(endDate)
  ) {
    return { startDate, endDate };
  }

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
 * Saves the picked range: in the database (upsert: the first save creates
 * the user's row, later ones update it) and in this device's cookie. Server
 * actions only, as only they may set cookies.
 */
export async function savePeriod(period: Period): Promise<void> {
  const supabase = await createClient();
  const [{ error }, { data: auth }, cookieStore] = await Promise.all([
    supabase.from("user_settings").upsert({
      period_start: period.startDate,
      period_end: period.endDate,
      updated_at: new Date().toISOString(),
    }),
    supabase.auth.getClaims(),
    cookies(),
  ]);
  if (error) throw error;
  const userId = auth?.claims.sub;
  if (!userId) return;
  cookieStore.set(
    PERIOD_COOKIE,
    `${userId}|${period.startDate}|${period.endDate}`,
    {
      httpOnly: true, // only the server reads it
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365, // a year; each new pick renews it
    },
  );
}
