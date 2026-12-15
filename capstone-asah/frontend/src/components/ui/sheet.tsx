"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Lembar bawah (ponsel) / dialog tengah (desktop) berbasis <dialog> bawaan:
 * fokus terkunci, Esc menutup, latar bisa diketuk untuk menutup.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const judulId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby={judulId}
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-ink/40 backdrop:animate-[fade-in_200ms_ease-out] open:flex sm:m-auto sm:max-w-md"
    >
      <div className="w-full animate-[sheet-up_260ms_var(--ease-out-expo)] rounded-t-[20px] bg-surface pb-[max(1rem,env(safe-area-inset-bottom))] shadow-sheet sm:animate-[fade-in_180ms_ease-out] sm:rounded-card">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-2">
          <div>
            <h2 id={judulId} className="text-lg font-bold text-ink">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-sm text-ink-2">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 -mt-1 grid size-11 place-items-center rounded-full text-ink-2 hover:bg-bg"
            aria-label="Tutup"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="px-5 pb-2">{children}</div>
      </div>
    </dialog>
  );
}
