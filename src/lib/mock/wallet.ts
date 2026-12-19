import type { Wallet } from "@/types/wallet";

export const MOCK_WALLETS: Wallet[] = [
  { id: "wlt-bca", name: "BCA", openingBalance: 8_000_000 },
  { id: "wlt-gopay", name: "GoPay", openingBalance: 0 },
  { id: "wlt-cash", name: "Cash", openingBalance: 0 },
];
