import { createClient } from "@supabase/supabase-js";
import { timeIn, todayIn } from "@/lib/cycle";
import { parseNotification } from "@/lib/parseNotification";
import { TIME_ZONE } from "@/lib/settings";

/** One phone notification, exactly as it was shown. */
type NotificationInput = { app: string; title: string; body: string };

/**
 * Turns a phone notification into a transaction dated now, for the account in
 * `NOTIFICATION_USER_ID`. True when it did; false when it couldn't be read
 * (another app, a promo, no matching wallet or category), and nothing is saved.
 * The phone has no login session, so this uses the secret key, which bypasses
 * RLS: call it only after checking the request's token. Every query names the
 * user itself for the same reason.
 */
export async function saveNotification(input: NotificationInput) {
  const userId = process.env.NOTIFICATION_USER_ID!;
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  // Both lists the parser needs, in one round trip.
  const [wallets, categories] = await Promise.all([
    supabase.from("wallets").select("id, name").eq("user_id", userId),
    supabase.from("categories").select("id, name, type").eq("user_id", userId),
  ]);
  if (wallets.error) throw wallets.error;
  if (categories.error) throw categories.error;

  const parsed = parseNotification(input, wallets.data, categories.data);
  if (!parsed) return false;

  const created = await supabase.from("transactions").insert({
    user_id: userId,
    type: parsed.type,
    date: todayIn(TIME_ZONE),
    time: timeIn(TIME_ZONE),
    name: parsed.name,
    amount: parsed.amount,
    wallet_id: parsed.walletId,
    category_id: parsed.categoryId,
  });
  if (created.error) throw created.error;
  return true;
}
