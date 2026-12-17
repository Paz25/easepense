/** Parse YYYY-MM-DD jadi Date lokal jam 00:00 (tidak bergeser karena timezone). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
