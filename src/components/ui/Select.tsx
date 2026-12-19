"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export type SelectOption = {
  value: string;
  label: string;
  /** Shown before the label, in the list and on the trigger. */
  icon?: ReactNode;
};

type Props = {
  options: SelectOption[];
  /** The initial choice; the component keeps track of later picks itself. */
  defaultValue?: string;
  /** Called with the picked value. */
  onChange?: (value: string) => void;
  /** Submits the choice with its form under this name. */
  name?: string;
  /** Shown while nothing is picked. */
  placeholder?: string;
  "aria-label"?: string;
  /** Size and font of the trigger, e.g. `h-12 w-full`. */
  className?: string;
  /** Which side of the trigger the list opens on; "top" near the screen bottom. */
  placement?: "bottom" | "top";
};

/**
 * A dropdown styled like the app's popovers. A native <select> can't be used:
 * the browser draws its open list and that can't be styled. Keyboard: arrows,
 * Home/End, Enter/Space to pick, Escape to close.
 */
export function Select({
  options,
  defaultValue = "",
  onChange,
  name,
  placeholder,
  "aria-label": ariaLabel,
  className,
  placement = "bottom",
}: Props) {
  const [selected, setSelected] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  // Index of the highlighted option (keyboard or hover).
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const optionId = (i: number) => `${id}-option-${i}`;

  const current = options.find((o) => o.value === selected);

  // Close on a press outside the dropdown.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keep the highlighted option visible when the arrows move past the edge.
  useEffect(() => {
    if (open) {
      document
        .getElementById(`${id}-option-${active}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [open, active, id]);

  /** Opens with the current choice highlighted (or the first option). */
  function openList() {
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === selected),
      ),
    );
    setOpen(true);
  }

  function pick(value: string) {
    setSelected(value);
    setOpen(false);
    onChange?.(value);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    const last = options.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(i + 1, last));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (options[active]) pick(options[active].value);
        break;
      case "Escape":
        // preventDefault tells the side panel this Escape is already handled.
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
    >
      {name && (
        <input
          type="hidden"
          name={name}
          value={selected}
        />
      )}
      <button
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        // Stops the browser "clicking" the button when Space is released.
        onKeyUp={(e) => e.key === " " && e.preventDefault()}
        className={cn(
          "flex h-full w-full cursor-pointer items-center gap-2 rounded-full bg-subtle pr-4 text-sm outline-none transition-colors hover:bg-subtle-hover focus-visible:ring-2 focus-visible:ring-fg/20",
          // An icon circle sits closer to the rounded edge than text does.
          current?.icon ? "pl-2" : "pl-4",
        )}
      >
        {current?.icon}
        <span
          className={cn("flex-1 truncate text-left", !current && "text-muted")}
        >
          {current?.label ?? placeholder}
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-muted transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label={ariaLabel}
        inert={!open}
        // Keeps focus on the trigger, so the keyboard keeps working.
        onMouseDown={(e) => e.preventDefault()}
        // Inside a <label>, a click would also "click" the trigger again.
        onClick={(e) => e.preventDefault()}
        className={cn(
          "absolute left-0 z-20 max-h-64 min-w-full overflow-y-auto rounded-3xl bg-panel p-2 shadow-xl ring-1 ring-black/5 dark:ring-white/10",
          "transition duration-200 ease-out",
          placement === "top"
            ? "bottom-full mb-2 origin-bottom"
            : "top-full mt-2 origin-top",
          open
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0",
        )}
      >
        {options.map((o, i) => (
          <li
            key={o.value}
            id={optionId(i)}
            role="option"
            aria-selected={o.value === selected}
            onClick={() => pick(o.value)}
            onPointerEnter={() => setActive(i)}
            className={cn(
              "flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full pr-3 text-sm",
              o.icon ? "py-1.5 pl-1.5" : "py-2 pl-3",
              i === active && "bg-subtle",
              o.value === selected && "font-semibold",
            )}
          >
            {o.icon}
            <span className="flex-1">{o.label}</span>
            {o.value === selected && (
              <Check
                size={18}
                aria-hidden="true"
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
