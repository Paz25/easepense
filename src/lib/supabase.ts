import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * A Supabase client acting as the logged-in user (session from cookies), so
 * RLS limits every query to their rows. Server Components, actions only.
 */
export async function createClient() {
  // Request-time only: the auth client compares the token expiry with
  // Date.now(), which Cache Components forbids while prerendering (the App
  // Shell from partialPrefetching can read cookies, so cookies() alone
  // doesn't stop it there).
  await connection();
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Components can't set cookies; the proxy refreshes the
            // session on every request instead.
          }
        },
      },
    },
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids from the URL go into queries; anything that isn't a uuid matches nothing. */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}
