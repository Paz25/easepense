"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  href: string;
  className?: string;
  "aria-label"?: string;
  children: ReactNode;
};

/**
 * A link to a side panel's URL (`?edit=<id>`, `?new=1`) that opens it
 * instantly: it only changes the URL in the browser (`pushState`, which Next
 * syncs with `useSearchParams`), and the page's `…PanelFromUrl` component
 * opens the panel from data already on screen. No server round trip. Still a
 * real link, so open-in-new-tab and a direct visit go through the server.
 */
export function PanelLink({ href, children, ...props }: Props) {
  return (
    <Link
      href={href}
      scroll={false}
      {...props}
      onClick={(e) => {
        // Let the browser handle new tab / new window / middle click.
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          return;
        }
        e.preventDefault();
        window.history.pushState(null, "", href);
      }}
    >
      {children}
    </Link>
  );
}
