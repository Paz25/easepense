"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/app/(app)/transactions/actions";
import { createClient } from "@/lib/supabase";

export async function signUp(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    return { errors: { password: "Use at least 8 characters." } };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email") ?? "").trim(),
    password,
  });
  if (error) return { errors: { form: error.message } };

  // No session means "Confirm email" is on in Supabase (see step 1).
  if (!data.session)
    return { errors: { form: "Check your email to confirm your account." } };
  redirect("/dashboard");
}
