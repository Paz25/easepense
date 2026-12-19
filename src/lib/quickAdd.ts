import type { Wallet } from "@/types/wallet";

export type QuickAddInput = {
  amount: number;
  name: string;
  /** In the order typed: [wallet], or [source, target] for a transfer. */
  walletIds: string[];
};

/**
 * Reads "<amount> <name> <wallet>", or with `walletCount` 2 (transfers)
 * "<amount> <name> <source wallet> [to] <target wallet>",
 * e.g. "35.000 Nasi Padang GoPay" or "500000 Top up BCA to GoPay".
 * - Amount: digits; `.` and `,` are thousand separators (Rupiah has no cents).
 * - Wallets: wallet names at the end, ignoring case, read from the right.
 *   Longest name first, so a wallet called "Bank Jago" wins over "Jago".
 * - Name: everything between the amount and the wallets.
 */
export function parseQuickAdd(
  text: string,
  wallets: Wallet[],
  walletCount: 1 | 2,
): QuickAddInput | { error: string } {
  const match = /^(\d[\d.,]*)\s+(.+)$/.exec(text.trim());
  if (!match) {
    return { error: "Start with the amount, e.g. 35000 Kopi GoPay." };
  }

  const amount = Number(match[1].replace(/[.,]/g, ""));
  if (amount <= 0) return { error: "Enter an amount above 0." };

  const byLongestName = [...wallets].sort(
    (a, b) => b.name.length - a.name.length,
  );
  let rest = match[2];
  const walletIds: string[] = [];
  for (let i = 0; i < walletCount; i++) {
    // The leading space lets "35000 GoPay" (no name) still find the wallet.
    const lower = ` ${rest.toLowerCase()}`;
    const wallet = byLongestName.find((w) =>
      lower.endsWith(` ${w.name.toLowerCase()}`),
    );
    if (!wallet) {
      const names = wallets.map((w) => w.name).join(", ");
      return {
        error:
          walletCount === 1
            ? `End with a wallet: ${names}.`
            : `End with two wallets, from then to: ${names}.`,
      };
    }
    walletIds.unshift(wallet.id); // read right to left, so add to the front
    rest = rest.slice(0, rest.length - wallet.name.length).trim();
    // Transfers may say "to" before the target wallet: "Top up BCA to GoPay".
    if (walletCount === 2 && i === 0) rest = rest.replace(/\s+to$/i, "");
  }

  if (!rest) {
    return {
      error: `Add a name between the amount and the ${walletCount === 1 ? "wallet" : "wallets"}.`,
    };
  }

  return { amount, name: rest, walletIds };
}
