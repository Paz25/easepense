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
  /**
   * Which edge of the trigger the list lines up with: "start" grows it to the
   * right, "end" to the left (for a trigger at the right end of its row).
   */
  align?: "start" | "end";
  /**
   * Typeable: the trigger is a text field that filters the list as you type.
   * Enter picks the top match, or the one chosen with the arrow keys.
   */
  searchable?: boolean;
};

/**
 * Options whose label contains the query (any case), those that start with
 * it first, so Enter right after typing picks the most likely one.
 */
function matching(options: SelectOption[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  const hits = options.filter((o) => o.label.toLowerCase().includes(q));
  const starts = (o: SelectOption) => o.label.toLowerCase().startsWith(q);
  return [...hits.filter(starts), ...hits.filter((o) => !starts(o))];
}

/**
 * A dropdown styled like the app's popovers. A native <select> can't be used:
 * the browser draws its open list and that can't be styled. Keyboard: arrows,
 * Home/End, Enter/Space to pick, Escape to close. `searchable` swaps the
 * button for a text field (Space types, Home/End move the caret).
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
  align = "start",
  searchable = false,
}: Props) {
  const [selected, setSelected] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  // What's typed in a searchable select; empty shows every option.
  const [query, setQuery] = useState("");
  // Index of the highlighted option in `shown` (keyboard or hover).
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const optionId = (i: number) => `${id}-option-${i}`;

  const current = options.find((o) => o.value === selected);
  const shown = matching(options, query);

  /** Closes the list and forgets what was typed. */
  function close() {
    setOpen(false);
    setQuery("");
  }

  // Close on a press outside the dropdown.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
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
    close();
    onChange?.(value);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    // In a text field Space types and Home/End move the caret.
    const pickKeys = searchable ? ["Enter"] : ["Enter", " "];
    if (!open) {
      // Enter also mustn't submit the form from a searchable field.
      if (["ArrowDown", "ArrowUp", ...pickKeys].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    const last = shown.length - 1;
    if (pickKeys.includes(e.key)) {
      e.preventDefault();
      if (shown[active]) pick(shown[active].value);
      return;
    }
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
      case "End":
        if (searchable) break;
        e.preventDefault();
        setActive(e.key === "Home" ? 0 : last);
        break;
      case "Escape":
        // preventDefault tells the side panel this Escape is already handled.
        e.preventDefault();
        close();
        break;
      case "Tab":
        close();
        break;
    }
  }

  // Shared by the button and the text field.
  const comboboxProps = {
    role: "combobox",
    "aria-label": ariaLabel,
    "aria-haspopup": "listbox",
    "aria-expanded": open,
    "aria-controls": `${id}-list`,
    "aria-activedescendant": open && shown[active] ? optionId(active) : undefined,
    onKeyDown,
  } as const;

  const chevron = (
    <ChevronDown
      size={18}
      aria-hidden="true"
      className={cn(
        "shrink-0 text-muted transition-transform",
        open && "rotate-180",
      )}
    />
  );

  // While typing, the icon would describe the old choice, not the query.
  const showIcon = current?.icon && !query;
  const triggerClass = cn(
    "flex h-full w-full items-center gap-2 rounded-full bg-subtle pr-4 text-sm transition-colors hover:bg-subtle-hover",
    // An icon circle sits closer to the rounded edge than text does.
    showIcon ? "pl-2" : "pl-4",
  );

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
      {searchable ? (
        // The pill is the wrapper, so its focus ring surrounds icon + text.
        <div className={cn(triggerClass, "cursor-text focus-ring-within")}>
          {showIcon && current.icon}
          <input
            {...comboboxProps}
            aria-autocomplete="list"
            autoComplete="off"
            // Closed: the choice. Open: what's typed, the choice as a hint.
            value={open ? query : (current?.label ?? "")}
            placeholder={open ? (current?.label ?? placeholder) : placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              // The top match is the one Enter picks.
              setActive(0);
              setOpen(true);
            }}
            onClick={() => (open ? close() : openList())}
            // Option clicks keep focus here (onMouseDown on the list), so a
            // blur means the user left the field: drop the half-typed text.
            onBlur={close}
            className="h-full min-w-0 flex-1 truncate bg-transparent outline-none placeholder:text-muted"
          />
          {chevron}
        </div>
      ) : (
        <button
          type="button"
          {...comboboxProps}
          onClick={() => (open ? close() : openList())}
          // Stops the browser "clicking" the button when Space is released.
          onKeyUp={(e) => e.key === " " && e.preventDefault()}
          className={cn(triggerClass, "cursor-pointer focus-ring")}
        >
          {current?.icon}
          <span
            className={cn(
              "flex-1 truncate text-left",
              !current && "text-muted",
            )}
          >
            {current?.label ?? placeholder}
          </span>
          {chevron}
        </button>
      )}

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
          "absolute z-20 max-h-64 min-w-full overflow-y-auto rounded-3xl bg-panel p-2 shadow-xl ring-1 ring-black/5 dark:ring-white/10",
          "transition duration-200 ease-out",
          align === "end" ? "right-0" : "left-0",
          // The scale-in grows from the corner next to the trigger.
          placement === "top"
            ? cn("bottom-full mb-2", align === "end" ? "origin-bottom-right" : "origin-bottom-left")
            : cn("top-full mt-2", align === "end" ? "origin-top-right" : "origin-top-left"),
          open
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0",
        )}
      >
        {shown.map((o, i) => (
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
        {shown.length === 0 && (
          <li className="px-3 py-2 text-sm text-muted">No matches</li>
        )}
      </ul>
    </div>
  );
}
