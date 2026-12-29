import type { ISODate } from "@/types/cycle";

/** One "Label : value" line of the email's details table (tabs or spaces around the colon). */
const FIELD = /^\s*([^:\n]+?)\s*:\s*(.+?)\s*$/gm;

/** "26 Dec 2026 22:27:30" → day, month name, year, hour, minute. */
const DATE = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4}) (\d{2}):(\d{2})/;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/**
 * The details a BCA transaction journal email adds to a transaction, or
 * undefined when it isn't one or has no field to name it by.
 * - Name: "From pocket <name>" for a pocket transfer, else the beneficiary.
 *   Add the label a QRIS payment uses (its merchant) once we have a sample.
 * - Time: Jakarta time, as the email shows it; seconds are dropped like the form does.
 */
export function parseEmail(text: string) {
  const fields = new Map<string, string>();
  for (const [, label, value] of text.matchAll(FIELD)) {
    fields.set(label.toLowerCase(), value);
  }

  const date = DATE.exec(fields.get("transaction date") ?? "");
  const month = date ? MONTHS.indexOf(date[2].toLowerCase()) + 1 : 0;
  const amountText = /IDR ([\d,]+(?:\.\d{2})?)/.exec(fields.get("amount") ?? "")?.[1];
  const pocket = fields.get("source pocket");
  const name = pocket ? `From pocket ${pocket}` : fields.get("beneficiary name");

  if (!date || !month || !amountText || !name) return undefined;
  const [, day, , year, hour, minute] = date;
  return {
    date: `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}` as ISODate,
    time: `${hour}:${minute}`,
    // "10,000.00" → 10000: commas are thousands; amounts are whole Rupiah.
    amount: Math.round(Number(amountText.replace(/,/g, ""))),
    name,
  };
}
