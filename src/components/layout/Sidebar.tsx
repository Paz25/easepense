"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/lib/nav-items";

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="shrink-0 flex order-last md:order-first">
      <nav className="flex md:flex-col items-center gap-3 w-full md:w-fit h-fit md:h-full overflow-y-auto p-3 bg-rail rounded-panel">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-center p-4 rounded-3xl transition-colors ${
                isActive
                  ? "bg-accent text-black"
                  : "text-rail-icon hover:bg-rail-active"
              }`}
            >
              <item.icon size={20} />
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
