import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type CardProps = {
  className?: string;
  children: ReactNode;
};

export function Card({ className, children }: CardProps) {
  return (
    <section
      className={cn(
        "flex min-h-[250px] flex-col gap-[18px] p-6 rounded-card",
        className,
      )}
    >
      {children}
    </section>
  );
}
