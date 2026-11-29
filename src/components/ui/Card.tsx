import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type CardProps = {
  title: string;
  icon: LucideIcon;
  /** Icon color, e.g. `text-blue`. */
  iconClassName: string;
  /** Surface color and grid span. */
  className?: string;
  children: ReactNode;
};

export function Card({
  title,
  icon: Icon,
  iconClassName,
  className,
  children,
}: CardProps) {
  return (
    <section
      className={cn(
        "flex min-h-[250px] flex-col gap-[18px] p-6 rounded-card",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white">
          <Icon
            className={iconClassName}
            size={18}
          />
        </div>
        <h2 className="font-bold">{title}</h2>
      </div>

      {children}
    </section>
  );
}
