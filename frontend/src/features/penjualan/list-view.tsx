"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus, Truck } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Button, buttonClasses } from "@/components/ui/button";
import { NavigasiHalaman, UkuranHalaman } from "@/components/ui/pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { FilterPeriode, useFilterPeriode } from "@/components/layout/filter-periode";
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
    b.kg += p.berat_pk;
    b.rp += p.total_penjualan;
  }
  return [...map.values()];
}

export function PenjualanListView() {
  const q = usePenjualanList();
  const nama = usePabrikNama();
  const [ukuranHalaman, setUkuranHalaman] = useState(10);
  const [halamanDipilih, setHalaman] = useState(1);
  const awalDaftar = useRef<HTMLDivElement>(null);
  const filter = useFilterPeriode(() => setHalaman(1));
  const penjualan = (q.data ?? []).filter(({ tanggal }) => filter.cocok(tanggal));
  const jumlahHalaman = Math.max(1, Math.ceil(penjualan.length / ukuranHalaman));
  const halaman = Math.min(halamanDipilih, jumlahHalaman);
  const mulai = (halaman - 1) * ukuranHalaman;
  const akhir = mulai + ukuranHalaman;
  const bulanTampil: Bulan[] = [];
  let posisi = 0;

  // Ringkasan bulan tetap mencakup seluruh penjualan dalam periode terpilih.
  for (const b of kelompokBulan(penjualan)) {
    const items = b.items.slice(Math.max(0, mulai - posisi), Math.max(0, akhir - posisi));
    posisi += b.items.length;
    if (items.length) bulanTampil.push({ ...b, items });
    if (posisi >= akhir) break;
  }

  function pindahHalaman(tujuan: number) {
    if (tujuan === halaman) return;
    setHalaman(tujuan);
    awalDaftar.current?.focus({ preventScroll: true });
    awalDaftar.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <>
      <PageHeader
        title="Penjualan"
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
        <FilterPeriode label="Periode penjualan" filter={filter}>
          <UkuranHalaman value={ukuranHalaman} onChange={(ukuran) => {
            setUkuranHalaman(ukuran);
            setHalaman(1);
          }} />
        </FilterPeriode>
        {q.isPending ? (
          <Skeleton className="h-64 rounded-card" />
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : !filter.siap ? (
          filter.belumLengkap && <p className="text-sm text-ink-2">Isi tanggal awal dan akhir untuk melihat penjualan.</p>
        ) : penjualan.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Truck className="size-6" aria-hidden />}
              text={filter.periode === "semua" ? "Belum ada penjualan PK yang dicatat." : "Tidak ada penjualan pada periode ini."}
              action={
                filter.periode === "semua" ? (
                  <Link href="/penjualan/baru" className={buttonClasses()}>
                    <Plus className="size-5" aria-hidden /> Catat penjualan pertama
                  </Link>
                ) : (
                  <Button variant="secondary" onClick={() => filter.gantiPeriode("semua")}>Lihat semua</Button>
                )
              }
            />
          </div>
        ) : (
          <div ref={awalDaftar} tabIndex={-1} className="flex scroll-mt-20 flex-col gap-6">
            {bulanTampil.map((b) => (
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
                          <span className="num block text-base font-bold text-ink">{formatKg(p.berat_pk)}</span>
                          <span className="num block text-sm text-ink-2">{formatRupiah(p.total_penjualan)}</span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {jumlahHalaman > 1 && (
              <NavigasiHalaman label="Halaman daftar penjualan" halaman={halaman} jumlahHalaman={jumlahHalaman} pindah={pindahHalaman} />
            )}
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
