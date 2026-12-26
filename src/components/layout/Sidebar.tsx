"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/lib/nav-items";
import { ProfileMenu } from "@/components/layout/ProfileMenu";
import type { CurrentUser } from "@/types/user";

export default function Sidebar({ user }: { user: Promise<CurrentUser> }) {
  const pathname = usePathname();

  return (
    // `relative`, and no overflow clipping: the profile menu is positioned
    // against the sidebar and must be able to stick out of it.
    <aside className="relative shrink-0 flex md:flex-col items-center gap-1 p-2 sm:gap-3 sm:p-3 bg-rail rounded-panel">
      <nav className="flex md:flex-col items-center gap-1 sm:gap-3">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.title}
              title={item.title}
              aria-current={isActive ? "page" : undefined}
              // 44px items on phones (5 items + avatar fit a 360px bar), 52px from `sm` (tablets and up).
              className={`focus-ring-rail flex items-center justify-center p-3 sm:p-4 rounded-3xl transition-colors ${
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

      <div className="ml-auto md:ml-0 md:mt-auto">
        {/* Same footprint as the avatar button while the session loads. */}
        <Suspense
          fallback={
            <div className="p-1 sm:p-2">
              <div className="size-9 animate-pulse rounded-full bg-rail-active" />
            </div>
          }
        >
          <ProfileMenu user={user} />
        </Suspense>
      </div>
    </aside>
  );
}
