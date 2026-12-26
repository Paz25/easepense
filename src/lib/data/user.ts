import { redirect } from "next/navigation";
import type { CurrentUser } from "@/types/user";
import { createClient } from "@/lib/supabase";

/**
 * The logged-in user's name and email, from the verified session token.
 * Registration asks no name, so it falls back to the email's part before "@".
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  // The proxy already sends logged-out visitors to /login; this covers a
  // session that expired between the proxy and this render.
  if (!claims?.email) redirect("/login");

  const name = claims.user_metadata?.name;
  return {
    name: typeof name === "string" && name ? name : claims.email.split("@")[0],
    email: claims.email,
  };
}
