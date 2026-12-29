import { createClient } from "@supabase/supabase-js";
import { timeIn, todayIn } from "@/lib/cycle";
import { parseNotification } from "@/lib/parseNotification";
import { TIME_ZONE } from "@/lib/settings";

/** One phone notification, exactly as it was shown. */
type NotificationInput = { app: string; title: string; body: string };

/**
 * Saves a raw notification for the account in `NOTIFICATION_USER_ID`, then
 * turns it into a transaction dated now. True when it did; false when it
 * couldn't be read, so it stays `pending`. The phone has no login session, so
 * this uses the secret key, which bypasses RLS: call it only after checking
 * the request's token. Every query names the user itself for the same reason.
 */
export async function saveNotification(input: NotificationInput) {
  const userId = process.env.NOTIFICATION_USER_ID!;
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  // The raw row first, so it's kept even if converting fails. The lists the
  // converter needs come in the same round trip.
  const [saved, wallets, categories] = await Promise.all([
    supabase
      .from("notifications")
      .insert({ ...input, user_id: userId })
      .select("id")
      .single(),
    supabase.from("wallets").select("id, name").eq("user_id", userId),
    supabase.from("categories").select("id, name, type").eq("user_id", userId),
  ]);
  if (saved.error) throw saved.error;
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

  const marked = await supabase
    .from("notifications")
    .update({ status: "done" })
    .eq("id", saved.data.id);
  if (marked.error) throw marked.error;
  return true;
}
