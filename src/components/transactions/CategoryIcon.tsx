import {
  ArrowLeftRight,
  Banknote,
  Briefcase,
  Car,
  Coffee,
  CupSoda,
  Ellipsis,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HandHeart,
  HeartPulse,
  House,
  Landmark,
  PiggyBank,
  Receipt,
  Repeat,
  RotateCcw,
  Send,
  ShoppingBag,
  ShoppingBasket,
  TrendingUp,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { ExpenseCategory, IncomeCategory } from "@/types/transaction";

/** Circle fill + icon colour per palette entry (tokens in globals.css). */
const COLORS = {
  red: "bg-cat-red-subtle text-cat-red-strong",
  amber: "bg-cat-amber-subtle text-cat-amber-strong",
  green: "bg-cat-green-subtle text-cat-green-strong",
  teal: "bg-cat-teal-subtle text-cat-teal-strong",
  blue: "bg-cat-blue-subtle text-cat-blue-strong",
  violet: "bg-cat-violet-subtle text-cat-violet-strong",
  pink: "bg-cat-pink-subtle text-cat-pink-strong",
  brown: "bg-cat-brown-subtle text-cat-brown-strong",
  gray: "bg-cat-gray-subtle text-cat-gray-strong",
};

type Style = { icon: LucideIcon; color: keyof typeof COLORS };

/** Every category needs an entry: TypeScript flags a missing one. */
const CATEGORY_STYLE: Record<ExpenseCategory | IncomeCategory, Style> = {
  // Expense
  "F&B": { icon: UtensilsCrossed, color: "red" },
  "Snack & Coffee": { icon: Coffee, color: "brown" },
  Drink: { icon: CupSoda, color: "teal" },
  Groceries: { icon: ShoppingBasket, color: "green" },
  Shopping: { icon: ShoppingBag, color: "pink" },
  Utility: { icon: Zap, color: "amber" },
  Housing: { icon: House, color: "brown" },
  Health: { icon: HeartPulse, color: "red" },
  Transportation: { icon: Car, color: "blue" },
  Education: { icon: GraduationCap, color: "violet" },
  Subscription: { icon: Repeat, color: "violet" },
  Entertainment: { icon: Gamepad2, color: "pink" },
  Donation: { icon: HandHeart, color: "red" },
  "Investment & Saving": { icon: PiggyBank, color: "green" },
  "Cash Out": { icon: Banknote, color: "gray" },
  "Admin Fee": { icon: Receipt, color: "gray" },
  Tax: { icon: Landmark, color: "amber" },
  Miscellaneous: { icon: Ellipsis, color: "gray" },
  // Both
  "Account Transfer": { icon: Send, color: "blue" },
  // Income
  Salary: { icon: Briefcase, color: "green" },
  Grant: { icon: Gift, color: "violet" },
  Saving: { icon: PiggyBank, color: "teal" },
  Investment: { icon: TrendingUp, color: "green" },
  "Cash In": { icon: HandCoins, color: "amber" },
  Reimburse: { icon: RotateCcw, color: "blue" },
};

/** Transfers have no category; they share one neutral icon. */
const TRANSFER_STYLE: Style = { icon: ArrowLeftRight, color: "gray" };

type Props = {
  /** Leave out for a transfer, which has no category. */
  category?: ExpenseCategory | IncomeCategory;
  /** 28px circle for dropdowns instead of 40px for list rows. */
  small?: boolean;
};

/** A category's icon in a coloured circle. */
export function CategoryIcon({ category, small }: Props) {
  // `?? Miscellaneous`: the database column is plain text, so a row edited by
  // hand can hold a name that isn't in the list; show the neutral icon.
  const { icon: Icon, color } = category
    ? (CATEGORY_STYLE[category] ?? CATEGORY_STYLE.Miscellaneous)
    : TRANSFER_STYLE;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        small ? "size-7" : "size-10",
        COLORS[color],
      )}
    >
      <Icon size={18} />
    </span>
  );
}
