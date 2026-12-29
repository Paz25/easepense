import { createClient } from "@supabase/supabase-js";
import { parseEmail } from "@/lib/parseEmail";

/** How far apart the notification and the email's time may be to count as one transaction. */
const MATCH_MINUTES = 10;

/** "22:27" or "22:27:00" → minutes since midnight. */
const minutesOf = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/**
 * Gives a BCA transaction email's details (name, exact time) to the matching
 * transaction of the account in `NOTIFICATION_USER_ID`: same day and amount,
 * within MATCH_MINUTES, the closest in time. True when it did; false when the
 * email couldn't be read or nothing matched. Sending the same email again
 * writes the same values, so retries are safe. Uses the secret key like
 * `saveNotification`: call it only after checking the request's token.
 */
export async function enrichFromEmail(body: string) {
  const parsed = parseEmail(body);
  if (!parsed) return false;

  const userId = process.env.NOTIFICATION_USER_ID!;
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const candidates = await supabase
    .from("transactions")
    .select("id, time")
    .eq("user_id", userId)
    .eq("date", parsed.date)
    .eq("amount", parsed.amount)
    .neq("type", "transfer")
    .is("deleted_at", null);
  if (candidates.error) throw candidates.error;

  const match = candidates.data
    .map((t) => ({ id: t.id, gap: Math.abs(minutesOf(t.time) - minutesOf(parsed.time)) }))
    .filter((t) => t.gap <= MATCH_MINUTES)
    .sort((a, b) => a.gap - b.gap)[0];
  if (!match) return false;

  const updated = await supabase
    .from("transactions")
    .update({ name: parsed.name, time: parsed.time })
    .eq("id", match.id);
  if (updated.error) throw updated.error;
  return true;
}
