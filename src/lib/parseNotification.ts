/**
 * myBCA's wording, e.g. "You spent IDR 42,000.00 at Food & Beverage." or
 * "You received IDR 10,000.00 from <sender> at Account Transfer category."
 * Groups: verb, amount, sender (received only), the bank's category.
 */
const BCA =
  /You (spent|received) IDR ([\d,]+(?:\.\d{2})?)(?: from (.+?))? at (.+?)(?: category)?\.?$/im;

/** The bank's category (lowercase) → the user's category it means, where the names differ. */
const ALIASES: Record<string, string> = { "food & beverage": "f&b" };

/** An expense whose category matches none of the user's goes here (a default category). */
const FALLBACK_EXPENSE = "miscellaneous";

type Named = { id: string; name: string };

/**
 * The transaction a notification describes, or undefined when it can't be
 * read: an unknown format (another app, a promo), no wallet whose name is in
 * the app's name, or no matching category. Those stay raw, to retry later.
 * - Wallet: "BCA" in "myBCA"; the longest name first, so "Bank Jago" beats "Jago".
 * - Name: the sender for money received, else the bank's category.
 */
export function parseNotification(
  notification: { app: string; title: string; body: string },
  wallets: Named[],
  categories: (Named & { type: string })[],
) {
  const match = BCA.exec(`${notification.title}\n${notification.body}`);
  if (!match) return undefined;
  const [, verb, amountText, sender, bankCategory] = match;

  const type: "income" | "expense" =
    verb.toLowerCase() === "received" ? "income" : "expense";
  // "10,000.00" → 10000: commas are thousands; amounts are whole Rupiah.
  const amount = Math.round(Number(amountText.replace(/,/g, "")));

  const app = notification.app.toLowerCase();
  const wallet = [...wallets]
    .sort((a, b) => b.name.length - a.name.length)
    .find((w) => app.includes(w.name.toLowerCase()));

  const wanted = bankCategory.toLowerCase();
  const ofType = categories.filter((c) => c.type === type);
  const category =
    ofType.find((c) => c.name.toLowerCase() === (ALIASES[wanted] ?? wanted)) ??
    (type === "expense"
      ? ofType.find((c) => c.name.toLowerCase() === FALLBACK_EXPENSE)
      : undefined);

  if (!wallet || !category || !(amount > 0)) return undefined;
  return {
    type,
    amount,
    name: sender ?? bankCategory,
    walletId: wallet.id,
    categoryId: category.id,
  };
}
