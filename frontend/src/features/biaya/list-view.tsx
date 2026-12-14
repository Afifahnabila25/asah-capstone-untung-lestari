"use client";
import Link from "next/link";
import { Plus, Receipt } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import { formatRupiah, formatTanggal, parseTanggal } from "@/lib/format";
import type { BiayaOperasional } from "@/types/contract";
import { useBiayaList } from "./hooks";
import { labelJenis } from "./jenis";

type Bulan = { key: string; label: string; items: BiayaOperasional[]; rp: number };

function kelompokBulan(list: BiayaOperasional[]): Bulan[] {
  const map = new Map<string, Bulan>();
  for (const b of list) {
    const key = b.tanggal.slice(0, 7);
    let g = map.get(key);
    if (!g) {
      g = { key, label: format(parseTanggal(b.tanggal), "MMMM yyyy", { locale: localeId }), items: [], rp: 0 };
      map.set(key, g);
    }
    g.items.push(b);
    g.rp += b.jumlah;
  }
  return [...map.values()];
}

/** Kontrak §20 belum punya GET /biaya-operasional/{id}, jadi baris tidak membuka halaman detail. */
export function BiayaListView() {
  const q = useBiayaList();
  const bulan = kelompokBulan(q.data ?? []);

  return (
    <>
      <PageHeader
        title="Biaya Operasional"
        description={q.data ? `${q.data.length} biaya tercatat` : undefined}
        actions={
          <span className="hidden lg:block">
            <Link href="/biaya/baru" className={buttonClasses({ size: "sm" })}>
              <Plus className="size-4" aria-hidden /> Catat Biaya
            </Link>
          </span>
        }
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:px-8 lg:pb-10">
        {q.isPending ? (
          <Skeleton className="h-64 rounded-card" />
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : bulan.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Receipt className="size-6" aria-hidden />}
              text="Belum ada biaya yang dicatat."
              action={
                <Link href="/biaya/baru" className={buttonClasses()}>
                  <Plus className="size-5" aria-hidden /> Catat biaya pertama
                </Link>
              }
            />
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {bulan.map((g) => (
              <section key={g.key} aria-labelledby={`b-${g.key}`}>
                <div className="sticky top-16 z-10 -mx-4 flex flex-wrap items-baseline justify-between gap-x-3 bg-bg/95 px-4 py-2 backdrop-blur-sm lg:mx-0 lg:px-0">
                  <h2 id={`b-${g.key}`} className="text-base font-bold text-ink capitalize">
                    {g.label}
                  </h2>
                  <p className="num text-sm text-ink-2">Total {formatRupiah(g.rp)}</p>
                </div>
                <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {g.items.map((b) => (
                    <li key={b.id} className="flex min-h-16 items-center gap-3 px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-semibold text-ink">{labelJenis(b.jenis_biaya)}</span>
                        <span className="block truncate text-sm text-ink-2">
                          <span className="num">{formatTanggal(b.tanggal)}</span>
                          {b.keterangan ? ` · ${b.keterangan}` : null}
                        </span>
                      </span>
                      <span className="num shrink-0 text-right text-base font-bold text-ink">{formatRupiah(b.jumlah)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
      <StickyAction>
        <Link href="/biaya/baru" className={buttonClasses({ block: true })}>
          <Plus className="size-5" aria-hidden /> Catat Biaya
        </Link>
      </StickyAction>
    </>
  );
}
