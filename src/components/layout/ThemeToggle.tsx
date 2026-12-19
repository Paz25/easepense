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
      className="flex items-center justify-center p-4 rounded-3xl text-rail-icon hover:bg-rail-active transition-colors cursor-pointer"
    >
      <Sun
        size={20}
        className="dark:hidden"
      />
      <Moon
        size={20}
        className="hidden dark:block"
      />
    </button>
  );
}
