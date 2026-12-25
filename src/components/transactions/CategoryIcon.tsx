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
  HatGlasses,
  HeartPulse,
  House,
  Landmark,
  Percent,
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
  Wallet,
  CreditCard,
  Smartphone,
  Coins,
  CircleDollarSign,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type {
  Category,
  CategoryColor,
  CategoryIconName,
} from "@/types/category";

/** Circle fill + icon colour per palette entry (tokens in globals.css). */
const COLORS: Record<CategoryColor, string> = {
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

/** The drawing for each icon key: TypeScript flags a missing one. */
const ICONS: Record<CategoryIconName, LucideIcon> = {
  "utensils-crossed": UtensilsCrossed,
  coffee: Coffee,
  "cup-soda": CupSoda,
  "shopping-basket": ShoppingBasket,
  "shopping-bag": ShoppingBag,
  zap: Zap,
  house: House,
  "heart-pulse": HeartPulse,
  car: Car,
  "graduation-cap": GraduationCap,
  repeat: Repeat,
  "gamepad-2": Gamepad2,
  "hand-heart": HandHeart,
  "piggy-bank": PiggyBank,
  banknote: Banknote,
  receipt: Receipt,
  landmark: Landmark,
  ellipsis: Ellipsis,
  send: Send,
  briefcase: Briefcase,
  gift: Gift,
  "trending-up": TrendingUp,
  "hand-coins": HandCoins,
  "rotate-ccw": RotateCcw,
  wallet: Wallet,
  "credit-card": CreditCard,
  smartphone: Smartphone,
  coins: Coins,
  percent: Percent,
  "hat-glasses": HatGlasses,
  "circle-dollar-sign": CircleDollarSign,
};

type Props = {
  /**
   * Its icon and colour (a category's, or a wallet's: same keys); leave out
   * for a transfer, which has no category.
   */
  category?: Pick<Category, "icon" | "color">;
  /** 28px circle for dropdowns instead of 40px for list rows. */
  small?: boolean;
};

/** A category's icon in a coloured circle. */
export function CategoryIcon({ category, small }: Props) {
  // Transfers share one neutral icon. `??`: icon and colour are plain text
  // in the database, so a row edited by hand can hold an unknown key.
  const Icon = category ? (ICONS[category.icon] ?? Ellipsis) : ArrowLeftRight;
  const color = category
    ? (COLORS[category.color] ?? COLORS.gray)
    : COLORS.gray;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        small ? "size-7" : "size-10",
        color,
      )}
    >
      <Icon size={18} />
    </span>
  );
}
