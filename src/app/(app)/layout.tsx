import { ReactNode } from "react";
import Sidebar from "@/components/layout/Sidebar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-4 h-screen p-4 sm:p-6">
      <Sidebar />
      <main className="min-w-0 flex-1 rounded-panel bg-white px-5 py-6 sm:px-8 sm:py-7">
        {children}
      </main>
    </div>
  );
}
