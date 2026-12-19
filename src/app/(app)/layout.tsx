import { ReactNode } from "react";
import Sidebar from "@/components/layout/Sidebar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-stretch gap-4 h-dvh p-4 sm:p-6">
      <Sidebar />
      {/* `relative`: pages can pin floating bars (e.g. QuickAdd) to the panel. */}
      <main className="relative min-w-0 flex-1 flex flex-col rounded-panel bg-panel overflow-hidden">
        <div className="flex-1 overflow-auto px-5 py-6 sm:px-8 sm:py-7 scroll-fade">
          {children}
        </div>
      </main>
    </div>
  );
}
