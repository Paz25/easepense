"use client";

import { useId, useState } from "react";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { cn } from "@/lib/cn";
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  type CategoryColor,
  type CategoryIconName,
} from "@/types/category";

/** The selected swatch: a ring, set off from it by the panel's colour. */
const SELECTED = "ring-2 ring-fg ring-offset-2 ring-offset-panel";
/**
 * Keyboard focus on a swatch's hidden radio, drawn on the swatch: the same
 * outline as `focus-ring`, pushed out past the selection ring.
 */
const FOCUS =
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-fg/50";

type Props = {
  /** The look to start on (the item's own, or a default for a new one). */
  defaultIcon: CategoryIconName;
  defaultColor: CategoryColor;
  /** Server errors for the `icon` / `color` fields, if any. */
  errors: { icon?: string; color?: string };
};

/**
 * Icon and colour pickers for a form (categories, wallets): two radio groups
 * submitted as `icon` and `color`. Each previews the other's choice: icons
 * in the chosen colour, colours with the chosen icon.
 */
export function IconColorPicker({ defaultIcon, defaultColor, errors }: Props) {
  // Kept here, not just in the form, so each group can preview the other.
  const [icon, setIcon] = useState(defaultIcon);
  const [color, setColor] = useState(defaultColor);
  const iconLabelId = useId();
  const colorLabelId = useId();

  return (
    <>
      {/* Radio groups, not `Field`: a <label> can't hold several controls. */}
      <div className="flex flex-col gap-2">
        <span
          id={iconLabelId}
          className="text-sm font-semibold"
        >
          Icon
        </span>
        <div
          role="radiogroup"
          aria-labelledby={iconLabelId}
          className="flex flex-wrap gap-2"
        >
          {CATEGORY_ICONS.map((i) => (
            <label
              key={i}
              className={cn(
                "cursor-pointer rounded-full",
                FOCUS,
                i === icon && SELECTED,
              )}
            >
              <input
                type="radio"
                name="icon"
                value={i}
                checked={i === icon}
                onChange={() => setIcon(i)}
                aria-label={i.replaceAll("-", " ")}
                className="sr-only"
              />
              <CategoryIcon category={{ icon: i, color }} />
            </label>
          ))}
        </div>
        {errors.icon && (
          <span className="text-xs text-danger-strong">{errors.icon}</span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span
          id={colorLabelId}
          className="text-sm font-semibold"
        >
          Colour
        </span>
        <div
          role="radiogroup"
          aria-labelledby={colorLabelId}
          className="flex flex-wrap gap-2"
        >
          {CATEGORY_COLORS.map((col) => (
            <label
              key={col}
              className={cn(
                "cursor-pointer rounded-full",
                FOCUS,
                col === color && SELECTED,
              )}
            >
              <input
                type="radio"
                name="color"
                value={col}
                checked={col === color}
                onChange={() => setColor(col)}
                aria-label={col}
                className="sr-only"
              />
              <CategoryIcon category={{ icon, color: col }} />
            </label>
          ))}
        </div>
        {errors.color && (
          <span className="text-xs text-danger-strong">{errors.color}</span>
        )}
      </div>
    </>
  );
}
