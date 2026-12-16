"use client";
import Link from "next/link";
import { Plus, Wheat } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import { formatKg, formatRupiah, parseTanggal } from "@/lib/format";
import type { PembelianRingkas } from "@/types/contract";
import { usePembelianList } from "./hooks";
import { PembelianRow } from "./pembelian-row";

type Bulan = { key: string; label: string; items: PembelianRingkas[]; kg: number; rp: number };

function kelompokBulan(list: PembelianRingkas[]): Bulan[] {
  const map = new Map<string, Bulan>();
  for (const p of list) {
    const key = p.tanggal.slice(0, 7);
    let b = map.get(key);
    if (!b) {
      b = { key, label: format(parseTanggal(p.tanggal), "MMMM yyyy", { locale: localeId }), items: [], kg: 0, rp: 0 };
      map.set(key, b);
    }
    b.items.push(p);
    b.kg += p.total_berat_gabah;
    b.rp += p.total_pembelian;
  }
  return [...map.values()];
}

export function PembelianListView() {
  const q = usePembelianList();
  const bulan = kelompokBulan(q.data ?? []);

  return (
    <>
      <PageHeader
        title="Pembelian Gabah"
        description={q.data ? `${q.data.length} nota tercatat` : undefined}
        actions={
          <span className="hidden lg:block">
            <Link href="/pembelian/baru" className={buttonClasses({ size: "sm" })}>
              <Plus className="size-4" aria-hidden /> Catat Pembelian
            </Link>
          </span>
        }
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:px-8 lg:pb-10">
        {q.isPending ? (
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex justify-between border-b border-line px-4 py-4 last:border-0">
                <Skeleton className="h-10 w-40" />
                <Skeleton className="h-10 w-24" />
              </div>
            ))}
          </div>
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : bulan.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Wheat className="size-6" aria-hidden />}
              text="Belum ada pembelian gabah yang dicatat."
              action={
                <Link href="/pembelian/baru" className={buttonClasses()}>
                  <Plus className="size-5" aria-hidden /> Catat pembelian pertama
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
                    {b.items.length} nota · {formatKg(b.kg)} · {formatRupiah(b.rp)}
                  </p>
                </div>
                <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {b.items.map((p) => (
                    <PembelianRow key={p.id} p={p} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
      <StickyAction>
        <Link href="/pembelian/baru" className={buttonClasses({ block: true })}>
          <Plus className="size-5" aria-hidden /> Catat Pembelian Gabah
        </Link>
      </StickyAction>
    </>
  );
}
