import type { Transaction } from "@/types/transaction";
import { Period } from "@/types/cycle";

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: "trx-001",
    date: "2026-11-25",
    type: "CR",
    category: "Salary",
    amount: 12_500_000,
    description: "Gaji bulan November",
  },
  {
    id: "trx-002",
    date: "2026-11-26",
    type: "DB",
    category: "Housing",
    amount: 3_500_000,
    description: "Bayar kos",
  },
  {
    id: "trx-003",
    date: "2026-11-27",
    type: "DB",
    category: "Utility",
    amount: 450_000,
    description: "Token listrik PLN",
  },
  {
    id: "trx-004",
    date: "2026-11-28",
    type: "DB",
    category: "Groceries",
    amount: 685_000,
    description: "Belanja bulanan supermarket",
  },
  {
    id: "trx-005",
    date: "2026-11-29",
    type: "DB",
    category: "Snack & Coffee",
    amount: 48_000,
    description: "Kopi susu gula aren",
  },
  {
    id: "trx-006",
    date: "2026-11-30",
    type: "DB",
    category: "Transportation",
    amount: 150_000,
    description: "Isi ulang e-money tol",
  },
  {
    id: "trx-007",
    date: "2026-12-01",
    type: "DB",
    category: "Subscription",
    amount: 186_000,
    description: "Langganan streaming musik & video",
  },
  {
    id: "trx-008",
    date: "2026-12-02",
    type: "CR",
    category: "Reimburse",
    amount: 320_000,
    description: "Reimburse transport kantor",
  },
  {
    id: "trx-009",
    date: "2026-12-03",
    type: "DB",
    category: "F&B",
    amount: 95_000,
    description: "Makan siang bareng tim",
  },
  {
    id: "trx-010",
    date: "2026-12-04",
    type: "DB",
    category: "Investment & Saving",
    amount: 2_000_000,
    description: "Top up reksa dana",
  },
  {
    id: "trx-011",
    date: "2026-12-10",
    type: "CR",
    category: "Salary",
    amount: 500_000,
    description: "Reimburse transport kantor",
  },
];

export function getMockTransaction(period: Period): Transaction[] {
  return MOCK_TRANSACTIONS.filter(
    (entry) => entry.date >= period.startDate && entry.date <= period.endDate,
  );
}
