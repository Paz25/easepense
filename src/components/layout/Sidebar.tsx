"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/lib/nav-items";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="shrink-0 flex md:flex-col items-center gap-3 order-last md:order-first overflow-auto p-3 bg-rail rounded-panel">
      <nav className="flex md:flex-col items-center gap-3">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-center p-4 rounded-3xl transition-colors ${
                isActive
                  ? "bg-accent hover:bg-accent-hover text-black"
                  : "text-rail-icon hover:bg-rail-active"
              }`}
            >
              <item.icon size={20} />
            </Link>
          );
        })}
      </nav>

      <div className="flex md:flex-col items-center gap-3 ml-auto md:ml-0 md:mt-auto">
        <ThemeToggle />
        <button
          type="button"
          aria-label="Account: Pasha"
          title="Pasha"
          className="flex items-center justify-center p-2 rounded-3xl hover:bg-rail-active transition-colors cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="flex items-center justify-center size-9 rounded-full bg-white text-black text-sm font-semibold"
          >
            P
          </span>
        </button>
      </div>
    </aside>
  );
}
