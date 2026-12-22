import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type CardProps = {
  icon: LucideIcon;
  title: string;
  /** Surface colour from the widget plus the grid span from the page. */
  className?: string;
  /** Icon colour: the card's `-strong` hue. */
  iconClassName?: string;
  /** Icon tile background; `bg-panel` unless the card is dark. */
  tileClassName?: string;
  /** Shown at the right of the header, e.g. a SegmentedControl. */
  action?: ReactNode;
  /** Shown at the right end of the title row, e.g. an InfoPopover. */
  info?: ReactNode;
  children: ReactNode;
};

/** Widget card: the shell plus its header (icon tile, title, optional action). */
export function Card({
  icon: Icon,
  title,
  className,
  iconClassName,
  tileClassName = "bg-panel",
  action,
  info,
  children,
}: CardProps) {
  return (
    <section
      className={cn(
        "flex min-h-[250px] flex-col gap-4.5 rounded-card p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                tileClassName,
              )}
            >
              <Icon
                size={18}
                className={iconClassName}
              />
            </div>
            <h2 className="font-bold">{title}</h2>
          </div>
          {info}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
