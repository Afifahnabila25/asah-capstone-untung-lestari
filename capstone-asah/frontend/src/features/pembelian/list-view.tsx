"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, Wheat } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Button, buttonClasses } from "@/components/ui/button";
import { FilterPeriode, useFilterPeriode } from "@/components/layout/filter-periode";
import { NavigasiHalaman, UkuranHalaman } from "@/components/ui/pagination";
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
  const [ukuranHalaman, setUkuranHalaman] = useState(10);
  const [halamanDipilih, setHalaman] = useState(1);
  const awalDaftar = useRef<HTMLDivElement>(null);
  const filter = useFilterPeriode(() => setHalaman(1));
  const nota = (q.data ?? []).filter(({ tanggal }) => filter.cocok(tanggal));
  const jumlahHalaman = Math.max(1, Math.ceil(nota.length / ukuranHalaman));
  const halaman = Math.min(halamanDipilih, jumlahHalaman);
  const mulai = (halaman - 1) * ukuranHalaman;
  const akhir = mulai + ukuranHalaman;
  const bulan = kelompokBulan(nota);

  // Ringkasan bulan mencakup seluruh nota dalam periode yang dipilih.
  const bulanTampil: (Bulan & { jumlahNotaBulan: number })[] = [];
  let posisi = 0;
  for (const b of bulan) {
    const items = b.items.slice(Math.max(0, mulai - posisi), Math.max(0, akhir - posisi));
    posisi += b.items.length;
    if (items.length) bulanTampil.push({ ...b, items, jumlahNotaBulan: b.items.length });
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
        <FilterPeriode label="Periode pembelian" filter={filter}>
          <UkuranHalaman value={ukuranHalaman} onChange={(ukuran) => {
            setUkuranHalaman(ukuran);
            setHalaman(1);
          }} />
        </FilterPeriode>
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
        ) : !filter.siap ? (
          filter.belumLengkap && <p className="text-sm text-ink-2">Isi tanggal awal dan akhir untuk melihat nota.</p>
        ) : bulan.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Wheat className="size-6" aria-hidden />}
              text={filter.periode === "semua" ? "Belum ada pembelian gabah yang dicatat." : "Tidak ada pembelian pada periode ini."}
              action={
                filter.periode === "semua" ? (
                  <Link href="/pembelian/baru" className={buttonClasses()}>
                    <Plus className="size-5" aria-hidden /> Catat pembelian pertama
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
                    {b.jumlahNotaBulan} nota · {formatKg(b.kg)} · {formatRupiah(b.rp)}
                  </p>
                </div>
                <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {b.items.map((p) => (
                    <PembelianRow key={p.id} p={p} />
                  ))}
                </ul>
              </section>
            ))}
            {jumlahHalaman > 1 && (
              <NavigasiHalaman label="Halaman daftar pembelian gabah" halaman={halaman} jumlahHalaman={jumlahHalaman} pindah={pindahHalaman} />
            )}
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
