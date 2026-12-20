import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

/** Kepala halaman putih untuk halaman selain Beranda. */
export function PageHeader({
  title,
  description,
  backHref,
  backLabel = "Kembali",
  actions,
  narrow,
  full,
}: {
  narrow?: boolean;
  /** Tanpa batas lebar, untuk halaman yang isinya selebar layar. */
  full?: boolean;
  title: string;
  description?: ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur-sm">
      <div className={`mx-auto flex min-h-16 items-center gap-2 px-4 py-2 lg:px-8 ${full ? "" : narrow ? "max-w-2xl" : "max-w-5xl"}`}>
        {backHref && (
          <Link
            href={backHref}
            aria-label={backLabel}
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-bg"
          >
            <ArrowLeft className="size-[22px]" aria-hidden />
          </Link>
        )}
        <div className={`min-w-0 flex-1 ${full ? "flex items-baseline gap-3" : ""}`}>
          <h1 className="truncate text-xl font-bold tracking-tight text-ink">{title}</h1>
          {description && <p className="truncate text-sm text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** Tombol aksi utama yang menempel di atas navigasi bawah (ponsel saja). */
export function StickyAction({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(var(--spacing-nav)+env(safe-area-inset-bottom))] z-20 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur-sm lg:hidden">
      {children}
    </div>
  );
}
