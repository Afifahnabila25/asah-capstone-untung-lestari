"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Truck, Warehouse } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { NavigasiHalaman, UkuranHalaman } from "@/components/ui/pagination";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import { formatKg, formatTanggal } from "@/lib/format";
import { usePabrikNama } from "@/features/master/hooks";
import { usePenjualanList } from "@/features/penjualan/hooks";
import { useHasilList } from "@/features/produksi/hooks";
import { kodeKloter } from "@/features/produksi/jenis";
import type { MutasiStok } from "@/types/contract";
import { useMutasiStok, useStok } from "./hooks";

type FilterMutasi = "semua" | "masuk" | "keluar";
const FILTER_MUTASI: { value: FilterMutasi; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "masuk", label: "Masuk" },
  { value: "keluar", label: "Keluar" },
];

export function StokView() {
  const stok = useStok();
  const mutasi = useMutasiStok();
  const [filter, setFilter] = useState<FilterMutasi>("semua");
  const [ukuranHalaman, setUkuranHalaman] = useState(10);
  const [halamanDipilih, setHalaman] = useState(1);
  const awalDaftar = useRef<HTMLDivElement>(null);

  const semua = mutasi.data ?? [];
  const tersaring = filter === "semua" ? semua : semua.filter((m) => m.jenis_mutasi === filter);
  const jumlahHalaman = Math.max(1, Math.ceil(tersaring.length / ukuranHalaman));
  const halaman = Math.min(halamanDipilih, jumlahHalaman);
  const mulai = (halaman - 1) * ukuranHalaman;
  const tampil = tersaring.slice(mulai, mulai + ukuranHalaman);

  function pindahHalaman(tujuan: number) {
    if (tujuan === halaman) return;
    setHalaman(tujuan);
    awalDaftar.current?.focus({ preventScroll: true });
    awalDaftar.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <>
      <PageHeader
        title="Stok Padi PK"
        actions={
          <span className="hidden lg:block">
            <Link href="/penjualan/baru" className={buttonClasses({ size: "sm" })}>
              <Truck className="size-4" aria-hidden /> Jual Padi PK
            </Link>
          </span>
        }
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:px-8 lg:pb-10">
        <div className="mb-4 rounded-card bg-brand">
          <Segmented
            label="Jenis mutasi stok"
            tone="onBrand"
            value={filter}
            options={FILTER_MUTASI}
            onChange={(pilihan) => {
              if (pilihan === filter) return;
              setFilter(pilihan);
              setHalaman(1);
            }}
          />
        </div>
        <section aria-label="Stok tersedia" className="mb-4 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
          <p className="text-sm text-ink-2">Padi PK tersedia</p>
          {stok.isPending ? (
            <Skeleton className="mt-1 h-10 w-40" />
          ) : stok.isError ? (
            <ErrorState title="Stok belum bisa dimuat" onRetry={() => stok.refetch()} className="py-4" />
          ) : (
            <p className="num mt-0.5 text-3xl font-bold tracking-tight text-ink">{formatKg(stok.data.stok_tersedia)}</p>
          )}
        </section>
        <div className="mb-4 sm:flex sm:justify-end">
          <UkuranHalaman value={ukuranHalaman} onChange={(ukuran) => {
            setUkuranHalaman(ukuran);
            setHalaman(1);
          }} />
        </div>
        {mutasi.isPending ? (
          <Skeleton className="h-64 rounded-card" />
        ) : mutasi.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => mutasi.refetch()} />
          </div>
        ) : tersaring.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Warehouse className="size-6" aria-hidden />}
              title={filter === "semua" ? "Belum ada Padi PK masuk atau keluar." : `Belum ada catatan Padi PK ${filter}.`}
              text={filter === "semua" ? "Stok bertambah saat hasil giling dicatat, dan berkurang saat Padi PK dijual." : undefined}
            />
          </div>
        ) : (
          <div ref={awalDaftar} tabIndex={-1} className="flex scroll-mt-20 flex-col gap-6">
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {tampil.map((m) => (
                <BarisMutasi key={m.id} m={m} />
              ))}
            </ul>
            {jumlahHalaman > 1 && (
              <NavigasiHalaman label="Halaman riwayat keluar masuk Padi PK" halaman={halaman} jumlahHalaman={jumlahHalaman} pindah={pindahHalaman} />
            )}
          </div>
        )}
      </div>
      <StickyAction>
        <Link href="/penjualan/baru" className={buttonClasses({ block: true })}>
          <Truck className="size-5" aria-hidden /> Jual Padi PK
        </Link>
      </StickyAction>
    </>
  );
}

function BarisMutasi({ m }: { m: MutasiStok }) {
  const hasil = useHasilList();
  const jual = usePenjualanList();
  const namaPabrik = usePabrikNama();
  const masuk = m.jenis_mutasi === "masuk";

  let judul = masuk ? "PK masuk" : "PK keluar";
  let href: string | null = null;
  if (m.sumber === "hasil_produksi") {
    const h = hasil.data?.find((x) => x.id === m.referensi_id);
    judul = h ? `Hasil giling ${kodeKloter("penggilingan", h.kloter_penggilingan_id)}` : "Hasil giling";
    if (h) href = `/produksi/penggilingan/${h.kloter_penggilingan_id}`;
  } else if (m.sumber === "penjualan") {
    const j = jual.data?.find((x) => x.id === m.referensi_id);
    judul = j ? `Dijual ke ${namaPabrik(j.pabrik_id)}` : "Penjualan";
    href = `/penjualan/${m.referensi_id}`;
  }

  const Ikon = masuk ? ArrowDownLeft : ArrowUpRight;
  const isi = (
    <>
      <span className={`hidden size-10 shrink-0 place-items-center rounded-full min-[400px]:grid ${masuk ? "bg-brand-tint text-brand" : "bg-bg text-ink-2"}`}>
        <Ikon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-ink">{judul}</span>
        <span className="num block text-sm text-ink-2">
          {masuk ? "Masuk" : "Keluar"} · {formatTanggal(m.tanggal)}
        </span>
      </span>
      <span className={`num shrink-0 text-base font-bold ${masuk ? "text-brand" : "text-ink"}`}>
        {masuk ? "+" : "−"}
        {formatKg(m.jumlah)}
      </span>
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-bg">
          {isi}
          <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
        </Link>
      ) : (
        <div className="flex min-h-16 items-center gap-3 px-4 py-3">{isi}</div>
      )}
    </li>
  );
}
