"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      className="flex items-center justify-center size-12 rounded-full bg-subtle hover:bg-subtle-hover transition-colors cursor-pointer"
    >
      <Sun
        size={18}
        className="dark:hidden"
      />
      <Moon
        size={18}
        className="hidden dark:block"
      />
    </button>
  );
}
