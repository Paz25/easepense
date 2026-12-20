"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Ctrl+Alt+T anywhere in the app opens the "New transaction" panel. On the
 * Transactions page it only changes the URL in the browser (instant, keeps
 * the filters); elsewhere it navigates there. Renders nothing.
 */
export function NewTransactionShortcut() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // `code`, not `key`: on a Mac, Option+T types "†".
      if (!e.ctrlKey || !e.altKey || e.shiftKey || e.metaKey) return;
      if (e.code !== "KeyT" || e.repeat) return;
      e.preventDefault();

      if (pathname === "/transactions") {
        const query = new URLSearchParams(window.location.search);
        query.delete("edit");
        query.set("new", "1");
        // Picked up by TransactionPanelFromUrl via useSearchParams.
        window.history.pushState(null, "", `/transactions?${query}`);
      } else {
        router.push("/transactions?new=1", { scroll: false });
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pathname, router]);

  return null;
}
