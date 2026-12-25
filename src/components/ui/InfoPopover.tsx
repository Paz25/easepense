"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

type Props = {
  /** Screen-reader name of the button, e.g. "How net flow is calculated". */
  label: string;
  /** Colours, hover and focus ring of the button, to suit the surface. */
  className?: string;
  /** Width of the panel, any Tailwind width class (e.g. `w-72`, `w-100`). */
  panelWidth?: string;
  children: ReactNode;
};

/**
 * An "i" button that opens a short explanation on tap or click (a hover
 * tooltip wouldn't work on phones). Closes on a second tap, a press outside
 * or Escape. The panel hangs below the button, right edges aligned, and
 * grows leftwards to `panelWidth`.
 */
export function InfoPopover({
  label,
  className,
  panelWidth = "w-80",
  children,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  // While open: close on a press outside, or on Escape (focus goes back to
  // the button so keyboard users don't lose their place).
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    // `relative`: the panel is positioned against this wrapper (the button),
    // not against the Card.
    <div
      ref={rootRef}
      className="relative"
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors",
          className,
        )}
      >
        <Info
          size={18}
          aria-hidden="true"
        />
      </button>

      <div
        id={id}
        inert={!open}
        className={cn(
          "absolute right-0 top-full z-20 mt-2 origin-top-right rounded-3xl bg-panel p-4 text-fg shadow-xl ring-1 ring-black/5 dark:ring-white/10",
          // Never wider than the screen minus the shell, panel and card
          // padding on the right (60px on phones) plus a 16px margin left.
          "max-w-[calc(100vw-5rem)]",
          panelWidth,
          "transition duration-200 ease-out",
          open
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0",
        )}
      >
        {children}
      </div>
    </div>
  );
}
