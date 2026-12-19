"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/app/(app)/transactions/actions";
import { createClient } from "@/lib/supabase";

export async function signIn(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return { errors: { form: "Wrong email or password." } };
  redirect("/dashboard");
}

/** Ends the session (clears its cookies) and goes back to the login page. */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
