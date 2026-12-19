import type { Wallet } from "@/types/wallet";
import { MOCK_WALLETS } from "@/lib/mock/wallet";

// Read-only for now: wallet management comes with the Settings page.
export async function listWallets(): Promise<Wallet[]> {
  return MOCK_WALLETS;
}
