import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "danger-ghost";
type Size = "md" | "sm";

export const dangerGhostClasses = "text-danger hover:bg-danger-tint active:bg-danger-tint";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-on-brand hover:bg-brand-press active:bg-brand-press shadow-card",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-bg active:bg-line",
  ghost: "text-brand hover:bg-brand-tint active:bg-brand-tint",
  danger: "bg-danger text-white hover:brightness-95",
  "danger-ghost": dangerGhostClasses,
};

const sizes: Record<Size, string> = {
  md: "h-12 px-5 text-base gap-2",
  sm: "h-10 px-3.5 text-sm gap-1.5",
};

/** Kelas tombol untuk elemen lain (mis. <Link>) agar tidak menaruh <button> di dalam <a>. */
export function buttonClasses({ variant = "primary", size = "md", block }: { variant?: Variant; size?: Size; block?: boolean } = {}) {
  return cn(
    "inline-flex items-center justify-center rounded-control font-semibold whitespace-nowrap select-none",
    "transition-[background-color,box-shadow,filter] duration-150",
    variants[variant],
    sizes[size],
    block && "w-full",
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, icon, block, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center rounded-control font-semibold whitespace-nowrap select-none",
        "transition-[background-color,box-shadow,filter] duration-150",
        "disabled:opacity-55 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : icon}
      <span>{children}</span>
    </button>
  );
});
