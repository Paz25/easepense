import type { ReactNode } from "react";

/** Text input / number input look used in forms (pill, `h-12`). */
export const INPUT_CLASS =
  "h-12 w-full rounded-full bg-subtle px-4 text-sm transition-colors hover:bg-subtle-hover focus-ring";

type Props = {
  label: string;
  /** Shown under the control in the danger colour. */
  error?: string;
  /** Shown under the control in muted text when there's no error. */
  hint?: string;
  children: ReactNode;
};

/** A form field: label above its control, then an error or hint below. */
export function Field({ label, error, hint, children }: Props) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {error ? (
        <span className="text-xs text-danger-strong">{error}</span>
      ) : (
        hint && <span className="text-xs text-muted">{hint}</span>
      )}
    </label>
  );
}
