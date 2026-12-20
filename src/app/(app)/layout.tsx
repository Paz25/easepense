import { ReactNode } from "react";
import { NewTransactionShortcut } from "@/components/layout/NewTransactionShortcut";
import Sidebar from "@/components/layout/Sidebar";
import { getCurrentUser } from "@/lib/data/user";

export default function AppLayout({ children }: { children: ReactNode }) {
  // Not awaited: the profile menu reads it under its own Suspense, so the
  // shell and the page don't wait for the session lookup.
  const user = getCurrentUser();
  return (
    <div className="flex flex-col md:flex-row md:items-stretch gap-4 h-dvh p-4 sm:p-6">
      <Sidebar user={user} />
      <NewTransactionShortcut />
      {/* `relative`: pages can pin floating bars (e.g. QuickAdd) to the panel. */}
      <main className="relative min-w-0 flex-1 flex flex-col rounded-panel bg-panel overflow-hidden">
        <div className="flex-1 overflow-auto px-5 py-6 sm:px-8 sm:py-7 scroll-fade">
          {children}
        </div>
      </main>
    </div>
  );
}
