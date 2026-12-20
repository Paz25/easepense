import { parseISODate } from "@/lib/date";

// English names; the parts are joined in `formatDateWithWeekday`.
const dateWithWeekday = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
});

const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function formatRupiah(
  value: number,
  { signed = false }: { signed?: boolean } = {},
) {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "−" : signed && rounded > 0 ? "+" : "";
  return `${sign}Rp ${number.format(Math.abs(rounded))}`;
}

export function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

/**
 * "2026-12-05" → "Sat, 05 Dec". `format()` would let the locale decide the
 * punctuation (en-GB gives "Sat 05 Dec"), so the parts are joined here.
 */
export function formatDateWithWeekday(iso: string) {
  const parts = dateWithWeekday.formatToParts(parseISODate(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value;
  return `${part("weekday")}, ${part("day")} ${part("month")}`;
}
