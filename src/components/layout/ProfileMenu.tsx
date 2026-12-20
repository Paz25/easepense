"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogOut, Moon, Settings } from "lucide-react";
import { cn } from "@/lib/cn";
import { signOut } from "@/app/(auth)/login/actions";
import type { CurrentUser } from "@/types/user";

/**
 * The avatar button at the end of the sidebar and its menu: who is signed in,
 * the dark mode switch, Settings and Sign out. The menu is positioned against
 * the sidebar (`relative` there): to its right on desktop, below it on phones.
 */
export function ProfileMenu({ user }: { user: Promise<CurrentUser> }) {
  // Suspends until the layout's session lookup resolves (Suspense in Sidebar).
  const { name, email } = use(user);
  const initial = name.charAt(0).toUpperCase();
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
        aria-label={`Profile: ${name}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "focus-ring-rail flex items-center justify-center rounded-3xl p-1 transition-colors hover:bg-rail-active cursor-pointer sm:p-2",
          open && "bg-rail-active",
        )}
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-black"
        >
          {initial}
        </span>
      </button>

      <div
        role="dialog"
        aria-label="Profile"
        inert={!open}
        className={cn(
          "absolute z-20 flex w-64 flex-col gap-1 rounded-3xl bg-panel p-2 text-fg shadow-xl ring-1 ring-black/5 dark:ring-white/10",
          // Phones: below the top bar, right-aligned with the avatar.
          // Desktop: right of the sidebar, bottom-aligned with the avatar.
          "right-0 top-full mt-2 origin-top-right md:top-auto md:right-auto md:bottom-0 md:left-full md:mt-0 md:ml-2 md:origin-bottom-left",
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
            {initial}
          </span>
          {/* Text block like a list row: name, then the email as secondary text. */}
          <span className="flex min-w-0 flex-col gap-1">
            <span className="truncate font-semibold">{name}</span>
            <span className="truncate text-xs text-muted">{email}</span>
          </span>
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

        {/* A form so the server action runs (and redirects) on submit. */}
        <form action={signOut}>
          <button
            type="submit"
            className="focus-ring flex h-10 w-full items-center gap-3 rounded-full px-3 text-sm transition-colors hover:bg-subtle cursor-pointer"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
