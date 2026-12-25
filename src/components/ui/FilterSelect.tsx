"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/Select";

type Props = {
  /** The URL search param this dropdown controls, e.g. "wallet". */
  param: string;
  /** Accessible name, e.g. "Filter by wallet". */
  label: string;
  /** Text of the first option, which clears the filter, e.g. "All wallets". */
  allLabel: string;
  options: { value: string; label: string }[];
  /** The active value; undefined shows the "all" option. */
  value?: string;
  /** Size and font of the trigger; compact (`h-9`) for filter rows. */
  className?: string;
  /** "end" for the last control in a row, so the list doesn't overflow it. */
  align?: "start" | "end";
};

/**
 * A dropdown that filters the page by writing its choice into the URL,
 * keeping the other search params (period, other filters).
 */
export function FilterSelect({
  param,
  label,
  allLabel,
  options,
  value,
  className = "h-9 font-semibold",
  align,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(next: string) {
    const query = new URLSearchParams(searchParams);
    if (next) query.set(param, next);
    else query.delete(param);
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    // `key` re-syncs the select's own state when the URL changes elsewhere,
    // e.g. a type chip clearing the category.
    <Select
      key={value ?? ""}
      aria-label={label}
      defaultValue={value ?? ""}
      onChange={onChange}
      options={[{ value: "", label: allLabel }, ...options]}
      className={className}
      align={align}
    />
  );
}
