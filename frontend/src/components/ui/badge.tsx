import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "brand" | "warn" | "danger";
const tones: Record<Tone, string> = {
  neutral: "bg-bg text-ink-2 border-line",
  brand: "bg-brand-tint text-brand border-brand/20",
  warn: "bg-warn-tint text-warn border-warn/25",
  danger: "bg-danger-tint text-danger border-danger/25",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-sm font-semibold whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Wajib menempel pada setiap hasil AI (kontrak §30). Tidak bisa disembunyikan. */
export function SimulationBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border border-dashed border-sim/50 bg-sim-tint px-2.5 text-sm font-bold tracking-wide text-sim",
        className,
      )}
    >
      <FlaskConical className="size-4" aria-hidden />
      DATA SIMULASI
    </span>
  );
}
