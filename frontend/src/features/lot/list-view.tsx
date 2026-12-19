"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ChevronRight, Package, Plus, Search, X } from "lucide-react";
import { Button, buttonClasses, dangerGhostClasses } from "@/components/ui/button";
import { NavigasiHalaman, UkuranHalaman } from "@/components/ui/pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/cn";
import { formatKg, formatTanggal } from "@/lib/format";
import { usePengepulList, usePengepulNama } from "@/features/master/hooks";
import type { Lot } from "@/types/contract";
import { useLotList } from "./hooks";
import { StatusBadge } from "./status-badge";
import { TAHAP, kodeLot, normalStatus, sudahSelesai } from "./status";

type Filter = "semua" | "aktif" | (typeof TAHAP)[number]["key"];

const FILTER: { value: Filter; label: string; cocok: (l: Lot) => boolean }[] = [
  { value: "semua", label: "Semua", cocok: () => true },
  { value: "aktif", label: "Belum selesai", cocok: (l) => !sudahSelesai(l.status) },
  ...TAHAP.map((t) => ({ value: t.key as Filter, label: t.label as string, cocok: (l: Lot) => normalStatus(l.status) === t.key })),
];

export function LotListView() {
  const q = useLotList();
  const nama = usePengepulNama();
  // Tunggu nama pengepul juga, supaya baris tidak sempat tampil sebagai "Pengepul #1".
  const pengepul = usePengepulList();
  const memuat = q.isPending || pengepul.isPending;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filter = (FILTER.find((f) => f.value === params.get("status"))?.value ?? "semua") as Filter;
  const [cari, setCari] = useState("");
  const [ukuranHalaman, setUkuranHalaman] = useState(10);
  const [halamanDipilih, setHalaman] = useState(1);
  const awalDaftar = useRef<HTMLDivElement>(null);

  function setFilter(f: Filter) {
    if (f === filter) return;
    setHalaman(1);
    const p = new URLSearchParams(params);
    if (f === "semua") p.delete("status");
    else p.set("status", f);
    router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
  }

  function ubahCari(kata: string) {
    setCari(kata);
    setHalaman(1);
  }

  const semua = useMemo(() => q.data ?? [], [q.data]);
  const aktif = FILTER.find((f) => f.value === filter)!;
  const kata = cari.trim().toLowerCase().replace(/^l-?0*/, "");
  const hasil = semua.filter(
    (l) =>
      aktif.cocok(l) &&
      (!kata || String(l.id).includes(kata) || kodeLot(l.id).toLowerCase().includes(cari.trim().toLowerCase()) || nama(l.pengepul_id).toLowerCase().includes(cari.trim().toLowerCase())),
  );
  const totalTersedia = semua.reduce((s, l) => s + l.berat_tersedia, 0);
  const jumlahHalaman = Math.max(1, Math.ceil(hasil.length / ukuranHalaman));
  const halaman = Math.min(halamanDipilih, jumlahHalaman);
  const mulai = (halaman - 1) * ukuranHalaman;
  const tampil = hasil.slice(mulai, mulai + ukuranHalaman);

  function pindahHalaman(tujuan: number) {
    if (tujuan === halaman) return;
    setHalaman(tujuan);
    awalDaftar.current?.focus({ preventScroll: true });
    awalDaftar.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <>
      <PageHeader
        title="Lot Gabah"
        description={q.data ? `${semua.length} lot · ${formatKg(totalTersedia)} belum diproses` : undefined}
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-10 lg:px-8">
        {memuat ? (
          <>
            <Skeleton className="h-12 rounded-control" />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-24 rounded-full" />
              ))}
            </div>
            <div className="mt-4 overflow-hidden rounded-card border border-line bg-surface">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex justify-between border-b border-line px-4 py-4 last:border-0">
                  <Skeleton className="h-10 w-40" />
                  <Skeleton className="h-10 w-24" />
                </div>
              ))}
            </div>
          </>
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : semua.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Package className="size-6" aria-hidden />}
              text="Lot terbentuk otomatis setiap kali pembelian gabah dicatat."
              action={
                <Link href="/pembelian/baru" className={buttonClasses()}>
                  <Plus className="size-5" aria-hidden /> Catat Pembelian Gabah
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-2" aria-hidden />
              <input
                type="search"
                value={cari}
                onChange={(e) => ubahCari(e.target.value)}
                placeholder="Cari lot atau pengepul"
                aria-label="Cari lot"
                className="h-12 w-full rounded-control border border-line-strong bg-surface pr-12 pl-11 text-base text-ink hover:border-ink-3 focus:border-brand focus:ring-3 focus:ring-brand/20 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {cari && (
                <button
                  type="button"
                  onClick={() => ubahCari("")}
                  aria-label="Hapus pencarian"
                  className={cn("absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-control", dangerGhostClasses)}
                >
                  <X className="size-5" aria-hidden />
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div role="group" aria-label="Saring menurut status" className="flex flex-wrap gap-2 sm:flex-1">
                {FILTER.map((f) => {
                  const on = f.value === filter;
                  const n = semua.filter(f.cocok).length;
                  return (
                    <button
                      key={f.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setFilter(f.value)}
                      className={cn(
                        "inline-flex h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors duration-150",
                        on ? "border-brand bg-brand text-on-brand" : "border-line-strong bg-surface text-ink hover:bg-bg",
                      )}
                    >
                      {f.label}
                      <span className={cn("num", on ? "text-on-brand-2" : "text-ink-2")}>{n}</span>
                    </button>
                  );
                })}
              </div>
              <UkuranHalaman value={ukuranHalaman} onChange={(ukuran) => {
                setUkuranHalaman(ukuran);
                setHalaman(1);
              }} />
            </div>

            <div ref={awalDaftar} tabIndex={-1} className="mt-4 scroll-mt-20 overflow-hidden rounded-card border border-line bg-surface">
              {hasil.length === 0 ? (
                <EmptyState
                  text={cari ? `Tidak ada lot yang cocok dengan "${cari.trim()}".` : `Tidak ada lot berstatus ${aktif.label.toLowerCase()}.`}
                  action={
                    <Button
                      variant="danger-ghost"
                      size="sm"
                      onClick={() => {
                        ubahCari("");
                        setFilter("semua");
                      }}
                    >
                      Hapus filter
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-line">
                  {tampil.map((l) => (
                    <LotRow key={l.id} lot={l} namaPengepul={nama(l.pengepul_id)} />
                  ))}
                </ul>
              )}
            </div>
            {jumlahHalaman > 1 ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-ink-2">
                  Menampilkan {mulai + 1}–{mulai + tampil.length} dari {hasil.length} lot
                </p>
                <NavigasiHalaman label="Halaman daftar lot gabah" halaman={halaman} jumlahHalaman={jumlahHalaman} pindah={pindahHalaman} />
              </div>
            ) : hasil.length > 0 && (cari || filter !== "semua") && (
              <p className="mt-2 text-sm text-ink-2">
                Menampilkan {hasil.length} dari {semua.length} lot
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}

function LotRow({ lot, namaPengepul }: { lot: Lot; namaPengepul: string }) {
  const habis = lot.berat_tersedia <= 0;
  return (
    <li>
      <Link href={`/lot/${lot.id}`} className="flex min-h-18 items-center gap-3 px-4 py-3 hover:bg-bg">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="num rounded-[6px] bg-bg px-2 py-0.5 text-sm font-bold text-ink">{kodeLot(lot.id)}</span>
            <span className="font-semibold text-ink">{namaPengepul}</span>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
            <StatusBadge status={lot.status} />
            <span className="whitespace-nowrap">Masuk {formatTanggal(lot.tanggal_masuk)}</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          {habis ? (
            <>
              <span className="block text-sm font-semibold text-ink-2">Semua diproses</span>
              <span className="num block text-sm text-ink-2">{formatKg(lot.berat_awal)}</span>
            </>
          ) : (
            <>
              <span className="num block text-base font-bold text-ink">{formatKg(lot.berat_tersedia)}</span>
              <span className="num block text-sm text-ink-2">
                {lot.berat_tersedia < lot.berat_awal ? `dari ${formatKg(lot.berat_awal)}` : "belum diproses"}
              </span>
            </>
          )}
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
      </Link>
    </li>
  );
}
