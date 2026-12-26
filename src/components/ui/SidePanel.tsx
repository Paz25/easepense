"use client";

import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/** What the panel's content gets: a way to close it, and whether it is. */
export type PanelControls = {
  /**
   * Slides the panel out, then runs `then` (e.g. a delete that redirects
   * itself) or, without it, goes back to `returnTo`.
   */
  close: (then?: () => void) => void;
  /** True from the moment closing starts: disable buttons meanwhile. */
  closing: boolean;
};

type Props = {
  title: string;
  /** Where to go once the panel has slid out. */
  returnTo: string;
  /** The panel's content; a function so it can close the panel itself. */
  children: (panel: PanelControls) => ReactNode;
};

/** A subscribe function for a value that never changes (see `isClient`). */
const subscribeNever = () => () => {};

/**
 * Full-screen dialog that slides in from the right over a dimmed page.
 * Closes (sliding out first) on ✕, a click on the dimmed area, Escape, or
 * when its content calls `close`.
 */
export function SidePanel({ title, returnTo, children }: Props) {
  const router = useRouter();
  const titleId = useId();
  // Set when closing starts. Holds what to run after the slide-out; wrapped
  // in an object because React would call a function passed to setState.
  const [closing, setClosing] = useState<{ then?: () => void } | null>(null);
  // true in the browser, false while rendering on the server (no `document`).
  const isClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // defaultPrevented: an open dropdown already used this Escape to close.
      // `??` keeps a close already in progress (e.g. a delete) unchanged.
      if (e.key === "Escape" && !e.defaultPrevented) {
        setClosing((current) => current ?? {});
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  /** Runs when the panel's slide-out finishes. */
  function onAnimationEnd(e: React.AnimationEvent<HTMLElement>) {
    // Ignore animations of elements inside the panel, and the slide-in.
    if (e.target !== e.currentTarget || !closing) return;
    if (closing.then) closing.then();
    else router.replace(returnTo, { scroll: false });
  }

  const close = (then?: () => void) => setClosing({ then });

  if (!isClient) return null;

  // Rendered into <body>, not in place: the main panel's `scroll-fade` mask
  // would otherwise clip this full-screen overlay to the main card.
  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-30 flex justify-end p-4 sm:p-6",
        closing && "pointer-events-none",
      )}
    >
      {/* Backdrop: clicking outside the panel closes it. */}
      <div
        aria-hidden="true"
        onClick={() => close()}
        className={cn(
          "absolute inset-0 bg-black/50",
          closing
            ? "animate-fade-out motion-reduce:[animation-duration:1ms]"
            : "animate-fade-in motion-reduce:animate-none",
        )}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onAnimationEnd={onAnimationEnd}
        className={cn(
          "relative flex h-full w-full max-w-xl flex-col gap-6 overflow-y-auto rounded-panel bg-panel px-5 py-6 shadow-xl ring-1 ring-black/5 sm:px-8 sm:py-7 dark:ring-white/10",
          // With reduced motion the exit still runs, at 1ms, so that
          // onAnimationEnd fires and the close completes.
          closing
            ? "animate-slide-out-right motion-reduce:[animation-duration:1ms]"
            : "animate-slide-in-right motion-reduce:animate-none",
        )}
      >
        <header className="flex items-center justify-between gap-4">
          <h2
            id={titleId}
            className="text-xl font-bold"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={() => close()}
            aria-label="Close"
            className="focus-ring flex size-9 items-center justify-center rounded-full transition-colors hover:bg-subtle cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        {children({ close, closing: closing !== null })}
      </aside>
    </div>,
    document.body,
  );
}
