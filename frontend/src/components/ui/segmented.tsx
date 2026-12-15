"use client";
import { cn } from "@/lib/cn";

type Option<T extends string> = { value: T; label: string };

/** Pilihan 2–4 opsi dalam satu baris (radiogroup). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  tone = "light",
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Option<T>[];
  label: string;
  tone?: "light" | "onBrand";
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "grid gap-1 rounded-control p-1",
        tone === "light" ? "bg-line/70" : "bg-black/15",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-10 min-w-0 truncate rounded-[8px] px-1 text-[13.5px] font-semibold min-[400px]:text-sm transition-[background-color,color,box-shadow] duration-150",
              tone === "light"
                ? on
                  ? "bg-surface text-ink shadow-card"
                  : "text-ink-2 hover:text-ink"
                : on
                  ? "bg-surface text-brand shadow-card"
                  : "text-on-brand-2 hover:text-on-brand",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
