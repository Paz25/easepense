"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, INPUT_CLASS } from "@/components/ui/Field";
import { signUp } from "./actions";

export default function RegisterPage() {
  const [state, action, pending] = useActionState(signUp, { errors: {} });
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas p-4 sm:p-6">
      <form
        action={action}
        className="flex w-full max-w-sm flex-col gap-4 rounded-panel bg-panel px-5 py-6 sm:px-8 sm:py-7"
      >
        <h1 className="text-title font-extrabold">Register</h1>
        <Field label="Email">
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className={INPUT_CLASS}
          />
        </Field>
        <Field
          label="Password"
          error={state.errors.password}
        >
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            className={INPUT_CLASS}
          />
        </Field>
        {state.errors.form && (
          <p className="text-xs text-danger-strong">{state.errors.form}</p>
        )}
        <button
          disabled={pending}
          className="h-12 rounded-full bg-accent px-6 text-sm font-semibold text-black transition-colors hover:bg-accent-hover focus-ring disabled:opacity-50"
        >
          Register
        </button>
        <p className="text-sm text-muted">
          Have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-fg focus-ring"
          >
            Log in
          </Link>
        </p>
      </form>
    </main>
  );
}
