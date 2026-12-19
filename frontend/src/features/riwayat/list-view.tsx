"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { NavigasiHalaman, UkuranHalaman } from "@/components/ui/pagination";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-header";
import { periodeOptions, rentangPeriode, type Periode as PeriodeBeranda } from "@/features/dashboard/hooks";
import { cn } from "@/lib/cn";
import { formatKg, formatRupiah, formatTanggalPanjang, hariIni, toTanggalApi } from "@/lib/format";
import type { RiwayatTransaksi } from "@/types/contract";
import { useRiwayat } from "./hooks";
import { FILTER_JENIS, infoJenis } from "./jenis";

type Periode = PeriodeBeranda | "semua" | "pilih";
const PERIODE: { value: Periode; label: string }[] = [
  ...periodeOptions,
  { value: "semua", label: "Semua" },
  { value: "pilih", label: "Custom" },
];
const TGL = /^\d{4}-\d{2}-\d{2}$/;

function rentang(p: Periode, dari: string, sampai: string) {
  if (p === "semua") return {};
  if (p === "pilih") return { tanggal_mulai: TGL.test(dari) ? dari : undefined, tanggal_akhir: TGL.test(sampai) ? sampai : undefined };
  const r = rentangPeriode(p);
  return { tanggal_mulai: toTanggalApi(r.mulai), tanggal_akhir: toTanggalApi(r.akhir) };
}

function kelompokHari(list: RiwayatTransaksi[]) {
  const map = new Map<string, RiwayatTransaksi[]>();
  for (const r of list) map.set(r.tanggal, [...(map.get(r.tanggal) ?? []), r]);
  return [...map.entries()];
}

export function RiwayatView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [ukuranHalaman, setUkuranHalaman] = useState(10);
  const [halamanDipilih, setHalaman] = useState(1);
  const awalDaftar = useRef<HTMLDivElement>(null);

  const pRaw = params.get("periode");
  const periode: Periode = PERIODE.some((o) => o.value === pRaw) ? (pRaw as Periode) : "bulan";
  const jenis = params.get("jenis") ?? "";
  const dari = params.get("dari") ?? "";
  const sampai = params.get("sampai") ?? "";

  // Filter disimpan di URL supaya tetap ada saat kembali dari halaman detail.
  const ubah = (k: string, v: string) => {
    if ((params.get(k) ?? "") === v) return;
    setHalaman(1);
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
  };
  const hapusFilter = () => {
    setHalaman(1);
    router.replace(pathname, { scroll: false });
  };

  const terbalik = periode === "pilih" && TGL.test(dari) && TGL.test(sampai) && dari > sampai;
  const q = useRiwayat({ ...rentang(periode, dari, sampai), jenis_transaksi: jenis || undefined }, !terbalik);
  const semua = q.data ?? [];
  const jumlahHalaman = Math.max(1, Math.ceil(semua.length / ukuranHalaman));
  const halaman = Math.min(halamanDipilih, jumlahHalaman);
  const mulai = (halaman - 1) * ukuranHalaman;
  const hari = kelompokHari(semua.slice(mulai, mulai + ukuranHalaman));
  const adaFilter = periode !== "bulan" || jenis !== "" || dari !== "" || sampai !== "";

  function pindahHalaman(tujuan: number) {
    if (tujuan === halaman) return;
    setHalaman(tujuan);
    awalDaftar.current?.focus({ preventScroll: true });
    awalDaftar.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <>
      <PageHeader title="Riwayat" description="Semua catatan, dari yang terbaru" />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-10 lg:px-8">
        <div className="rounded-card bg-brand">
          <Segmented
            label="Periode riwayat"
            tone="onBrand"
            value={periode}
            onChange={(v) => ubah("periode", v === "bulan" ? "" : v)}
            options={PERIODE}
            className="[grid-template-columns:repeat(3,minmax(0,1fr))]! sm:[grid-template-columns:repeat(6,minmax(0,1fr))]!"
          />
        </div>

        {periode === "pilih" && (
          <div className="mt-3 grid gap-3 min-[360px]:grid-cols-2">
            <Field label="Dari tanggal" className="min-w-0" error={terbalik ? "Pilih tanggal yang sama atau sebelum tanggal akhir." : undefined}>
              {({ id, describedBy, invalid }) => (
                <Input id={id} type="date" className="min-w-0" max={hariIni()} value={dari} aria-describedby={describedBy} aria-invalid={invalid} onChange={(e) => ubah("dari", e.target.value)} />
              )}
            </Field>
            <Field label="Sampai tanggal" className="min-w-0">
              {({ id }) => <Input id={id} type="date" className="min-w-0" max={hariIni()} value={sampai} onChange={(e) => ubah("sampai", e.target.value)} />}
            </Field>
          </div>
        )}

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div role="group" aria-label="Saring menurut jenis" className="flex flex-wrap gap-2 sm:flex-1">
            {FILTER_JENIS.map((f) => {
              const on = f.value === jenis;
              return (
                <button
                  key={f.value || "semua"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => ubah("jenis", f.value)}
                  className={cn(
                    "inline-flex h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors duration-150",
                    on ? "border-brand bg-brand text-on-brand" : "border-line-strong bg-surface text-ink hover:bg-bg",
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <UkuranHalaman value={ukuranHalaman} onChange={(ukuran) => {
            setUkuranHalaman(ukuran);
            setHalaman(1);
          }} />
        </div>

        <div className="mt-4" aria-busy={q.isFetching}>
          {terbalik ? null : q.isPending ? (
            <div className="overflow-hidden rounded-card border border-line bg-surface">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex justify-between border-b border-line px-4 py-4 last:border-0">
                  <Skeleton className="h-10 w-44" />
                  <Skeleton className="h-10 w-24" />
                </div>
              ))}
            </div>
          ) : q.isError && !semua.length ? (
            <div className="rounded-card border border-line bg-surface">
              <ErrorState title="Riwayat belum bisa dimuat" onRetry={() => q.refetch()} />
            </div>
          ) : hari.length === 0 ? (
            <div className="rounded-card border border-line bg-surface">
              <EmptyState
                icon={<History className="size-6" aria-hidden />}
                text={adaFilter ? "Coba periode lain atau pilih jenis Semua." : "Catatan pembelian, produksi, penjualan, dan biaya akan muncul di sini."}
                action={
                  adaFilter ? (
                    <Button variant="danger-ghost" onClick={hapusFilter}>
                      Hapus filter
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div ref={awalDaftar} tabIndex={-1} className={cn("flex scroll-mt-20 flex-col gap-6 transition-opacity", q.isFetching && "opacity-60")}>
              {hari.map(([tgl, items]) => (
                <section key={tgl} aria-labelledby={`h-${tgl}`}>
                  <h2 id={`h-${tgl}`} className="sticky top-16 z-10 -mx-4 bg-bg/95 px-4 py-2 text-base font-bold text-ink backdrop-blur-sm lg:mx-0 lg:px-0">
                    {formatTanggalPanjang(tgl)}
                  </h2>
                  <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                    {items.map((r) => (
                      <li key={`${r.jenis_transaksi}-${r.referensi_id}`}>
                        <Baris r={r} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              {jumlahHalaman > 1 && (
                <NavigasiHalaman label="Halaman daftar riwayat" halaman={halaman} jumlahHalaman={jumlahHalaman} pindah={pindahHalaman} />
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function Baris({ r }: { r: RiwayatTransaksi }) {
  const info = infoJenis(r.jenis_transaksi);
  const href = info.href?.(r.referensi_id) ?? (r.jenis_transaksi === "biaya" ? "/biaya" : undefined);
  const Icon = info.icon;
  const angka = [r.berat != null ? formatKg(r.berat) : null, r.nilai != null ? formatRupiah(r.nilai) : null].filter(Boolean);

  const isi = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-tint text-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold text-ink">{info.label}</span>
        {r.keterangan && <span className="block truncate text-sm text-ink-2">{r.keterangan}</span>}
      </span>
      <span className="shrink-0 text-right">
        {angka[0] && <span className="num block text-base font-bold text-ink">{angka[0]}</span>}
        {angka[1] && <span className="num block text-sm text-ink-2">{angka[1]}</span>}
      </span>
      {href ? <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden /> : <span className="w-5 shrink-0" aria-hidden />}
    </>
  );
  const kelas = "flex min-h-16 items-center gap-3 px-4 py-3";
  return href ? (
    <Link href={href} className={cn(kelas, "hover:bg-bg")}>
      {isi}
    </Link>
  ) : (
    <div className={kelas}>{isi}</div>
  );
}
