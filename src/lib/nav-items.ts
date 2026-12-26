import {
  LayoutDashboard,
  ArrowLeftRight,
  PiggyBank,
  ChartColumn,
  Wallet,
} from "lucide-react";

export const navItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Transactions",
    href: "/transactions",
    icon: ArrowLeftRight,
  },
  {
    title: "Wallets & Categories",
    href: "/wallets",
    icon: Wallet,
  },
  {
    title: "Budgets",
    href: "/budgets",
    icon: PiggyBank,
  },
  {
    title: "Reports",
    href: "/reports",
    icon: ChartColumn,
  },
];
