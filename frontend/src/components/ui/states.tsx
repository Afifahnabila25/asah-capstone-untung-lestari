import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RotateCw, SearchX } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/cn";

export function EmptyState({
  title = "Tidak ada data.",
  text,
  action,
  icon,
  className,
}: {
  title?: string;
  text?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-bg text-ink-2">{icon ?? <Inbox className="size-6" aria-hidden />}</div>
      <p className="text-base font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-ink-2">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Data belum bisa dimuat",
  text,
  onRetry,
  notFound,
  className,
}: {
  title?: string;
  text?: string;
  onRetry?: () => void;
  notFound?: boolean;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-danger-tint text-danger">
        {notFound ? <SearchX className="size-6" aria-hidden /> : <AlertTriangle className="size-6" aria-hidden />}
      </div>
      <p className="text-base font-semibold text-ink">{notFound ? "Data tidak ditemukan" : title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-ink-2">{text}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" icon={<RotateCw className="size-4" aria-hidden />} onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function Alert({
  tone = "danger",
  title,
  children,
  action,
}: {
  tone?: "danger" | "warn";
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const tones = {
    danger: "bg-danger-tint border-danger/25 text-danger",
    warn: "bg-warn-tint border-warn/25 text-warn",
  };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-card border p-4", tones[tone])}>
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-sm text-ink">{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}
