"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Moon, Settings } from "lucide-react";
import { cn } from "@/lib/cn";

// TODO: take these from the logged-in user once auth exists.
const USER = { name: "Pasha", initial: "P" };

/**
 * The avatar button at the end of the sidebar and its menu: who is signed in,
 * the dark mode switch, and Settings. The menu is positioned against the
 * sidebar (`relative` there): to its right on desktop, above it on phones.
 */
export function ProfileMenu() {
  const [open, setOpen] = useState(false);
  // Read from <html> when the menu opens; the theme script in the root
  // layout sets the class before the page renders.
  const [dark, setDark] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggleOpen() {
    if (!open) setDark(document.documentElement.classList.contains("dark"));
    setOpen((o) => !o);
  }

  function toggleTheme() {
    const next = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  }

  return (
    <div ref={rootRef}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={`Profile: ${USER.name}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "focus-ring-rail flex items-center justify-center rounded-3xl p-1.5 transition-colors hover:bg-rail-active cursor-pointer md:p-2",
          open && "bg-rail-active",
        )}
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-black"
        >
          {USER.initial}
        </span>
      </button>

      <div
        role="dialog"
        aria-label="Profile"
        inert={!open}
        className={cn(
          "absolute z-20 flex w-64 flex-col gap-1 rounded-3xl bg-panel p-2 text-fg shadow-xl ring-1 ring-black/5 dark:ring-white/10",
          // Phones: above the bottom bar, right-aligned with the avatar.
          // Desktop: right of the sidebar, bottom-aligned with the avatar.
          "right-0 bottom-full mb-2 origin-bottom-right md:right-auto md:bottom-0 md:left-full md:mb-0 md:ml-2 md:origin-bottom-left",
          "transition duration-200 ease-out",
          open
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0",
        )}
      >
        <div className="flex items-center gap-3 px-3 py-2">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-fg text-sm font-semibold text-panel"
          >
            {USER.initial}
          </span>
          <span className="truncate font-semibold">{USER.name}</span>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={dark}
          onClick={toggleTheme}
          className="focus-ring flex h-10 items-center gap-3 rounded-full px-3 text-sm transition-colors hover:bg-subtle cursor-pointer"
        >
          <Moon size={18} />
          <span className="flex-1 text-left">Dark mode</span>
          {/* Switch: track fills and the knob slides right when on. */}
          <span
            aria-hidden="true"
            className={cn(
              "flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors",
              dark ? "bg-fg" : "bg-subtle-hover",
            )}
          >
            <span
              className={cn(
                "size-5 rounded-full bg-panel transition-transform",
                dark && "translate-x-4",
              )}
            />
          </span>
        </button>

        <Link
          href="/settings"
          onClick={() => setOpen(false)}
          className="focus-ring flex h-10 items-center gap-3 rounded-full px-3 text-sm transition-colors hover:bg-subtle"
        >
          <Settings size={18} />
          Settings
        </Link>
      </div>
    </div>
  );
}
