"use client";
import Link from "next/link";
import { ChevronRight, Plus, Truck } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import { formatKg, formatRupiah, formatTanggal, parseTanggal } from "@/lib/format";
import { usePabrikNama } from "@/features/master/hooks";
import type { Penjualan } from "@/types/contract";
import { usePenjualanList } from "./hooks";

type Bulan = { key: string; label: string; items: Penjualan[]; kg: number; rp: number };

function kelompokBulan(list: Penjualan[]): Bulan[] {
  const map = new Map<string, Bulan>();
  for (const p of list) {
    const key = p.tanggal.slice(0, 7);
    let b = map.get(key);
    if (!b) {
      b = { key, label: format(parseTanggal(p.tanggal), "MMMM yyyy", { locale: localeId }), items: [], kg: 0, rp: 0 };
      map.set(key, b);
    }
    b.items.push(p);
    b.kg += p.berat_beras;
    b.rp += p.total_penjualan;
  }
  return [...map.values()];
}

export function PenjualanListView() {
  const q = usePenjualanList();
  const nama = usePabrikNama();
  const bulan = kelompokBulan(q.data ?? []);

  return (
    <>
      <PageHeader
        title="Penjualan Beras"
        description={q.data ? `${q.data.length} penjualan tercatat` : undefined}
        actions={
          <span className="hidden lg:block">
            <Link href="/penjualan/baru" className={buttonClasses({ size: "sm" })}>
              <Plus className="size-4" aria-hidden /> Catat Penjualan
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
              icon={<Truck className="size-6" aria-hidden />}
              text="Belum ada penjualan beras yang dicatat."
              action={
                <Link href="/penjualan/baru" className={buttonClasses()}>
                  <Plus className="size-5" aria-hidden /> Catat penjualan pertama
                </Link>
              }
            />
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {bulan.map((b) => (
              <section key={b.key} aria-labelledby={`b-${b.key}`}>
                <div className="sticky top-16 z-10 -mx-4 flex flex-wrap items-baseline justify-between gap-x-3 bg-bg/95 px-4 py-2 backdrop-blur-sm lg:mx-0 lg:px-0">
                  <h2 id={`b-${b.key}`} className="text-base font-bold text-ink capitalize">
                    {b.label}
                  </h2>
                  <p className="num text-sm text-ink-2">
                    {formatKg(b.kg)} · {formatRupiah(b.rp)}
                  </p>
                </div>
                <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {b.items.map((p) => (
                    <li key={p.id}>
                      <Link href={`/penjualan/${p.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-bg">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-base font-semibold text-ink">{nama(p.pabrik_id)}</span>
                          <span className="num block text-sm text-ink-2">{formatTanggal(p.tanggal)}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="num block text-base font-bold text-ink">{formatKg(p.berat_beras)}</span>
                          <span className="num block text-sm text-ink-2">{formatRupiah(p.total_penjualan)}</span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
      <StickyAction>
        <Link href="/penjualan/baru" className={buttonClasses({ block: true })}>
          <Plus className="size-5" aria-hidden /> Catat Penjualan
        </Link>
      </StickyAction>
    </>
  );
}
