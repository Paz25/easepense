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
