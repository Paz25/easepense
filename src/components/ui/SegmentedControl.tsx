import { cn } from "@/lib/cn";

type Option<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-full bg-panel p-1"
    >
      {options.map((option) => {
        const active = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "focus-ring h-9 px-4 rounded-full text-sm font-semibold transition-colors cursor-pointer",
              active ? "bg-fg text-panel" : "text-ink hover:bg-subtle",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
