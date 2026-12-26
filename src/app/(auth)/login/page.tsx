"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, INPUT_CLASS } from "@/components/ui/Field";
import { signIn } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, { errors: {} });
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas p-4 sm:p-6">
      <form
        action={action}
        className="flex w-full max-w-sm flex-col gap-4 rounded-panel bg-panel px-5 py-6 sm:px-8 sm:py-7"
      >
        <h1 className="text-title font-extrabold">Log in</h1>
        <Field label="Email">
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className={INPUT_CLASS}
          />
        </Field>
        <Field label="Password">
          <input
            name="password"
            type="password"
            autoComplete="current-password"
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
          Log in
        </button>
        <p className="text-sm text-muted">
          No account?{" "}
          <Link
            href="/register"
            className="font-semibold text-fg focus-ring"
          >
            Register
          </Link>
        </p>
      </form>
    </main>
  );
}
