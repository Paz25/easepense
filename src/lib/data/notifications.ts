import { createClient } from "@supabase/supabase-js";

/** One phone notification, exactly as it was shown. */
type NotificationInput = { app: string; title: string; body: string };

/**
 * Saves a raw notification for the account in `NOTIFICATION_USER_ID`. The
 * phone has no login session, so this uses the secret key, which bypasses
 * RLS: call it only after checking the request's token.
 */
export async function saveNotification(input: NotificationInput) {
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await supabase
    .from("notifications")
    .insert({ ...input, user_id: process.env.NOTIFICATION_USER_ID! });
  if (error) throw error;
}
