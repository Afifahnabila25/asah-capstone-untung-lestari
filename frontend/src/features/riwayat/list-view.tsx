"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-header";
import { rentangPeriode } from "@/features/dashboard/hooks";
import { cn } from "@/lib/cn";
import { formatKg, formatRupiah, formatTanggalPanjang, hariIni, toTanggalApi } from "@/lib/format";
import type { RiwayatTransaksi } from "@/types/contract";
import { useRiwayat } from "./hooks";
import { FILTER_JENIS, infoJenis } from "./jenis";

type Periode = "bulan" | "bulan-lalu" | "semua" | "pilih";
const PERIODE: { value: Periode; label: string }[] = [
  { value: "bulan", label: "Bulan ini" },
  { value: "bulan-lalu", label: "Bulan lalu" },
  { value: "semua", label: "Semua" },
  { value: "pilih", label: "Pilih" },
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

  const pRaw = params.get("periode");
  const periode: Periode = PERIODE.some((o) => o.value === pRaw) ? (pRaw as Periode) : "bulan";
  const jenis = params.get("jenis") ?? "";
  const dari = params.get("dari") ?? "";
  const sampai = params.get("sampai") ?? "";

  // Filter disimpan di URL supaya tetap ada saat kembali dari halaman detail.
  const ubah = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
  };
  const hapusFilter = () => router.replace(pathname, { scroll: false });

  const terbalik = periode === "pilih" && TGL.test(dari) && TGL.test(sampai) && dari > sampai;
  const q = useRiwayat({ ...rentang(periode, dari, sampai), jenis_transaksi: jenis || undefined });
  const semua = q.data?.pages.flat() ?? [];
  const hari = kelompokHari(semua);
  const adaFilter = periode !== "bulan" || jenis !== "" || dari !== "" || sampai !== "";

  return (
    <>
      <PageHeader title="Riwayat" description="Semua catatan, dari yang terbaru" />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-10 lg:px-8">
        <Segmented label="Periode" value={periode} onChange={(v) => ubah("periode", v === "bulan" ? "" : v)} options={PERIODE} />

        {periode === "pilih" && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Dari tanggal" error={terbalik ? "Harus sebelum tanggal akhir" : undefined}>
              {({ id, describedBy, invalid }) => (
                <Input id={id} type="date" max={hariIni()} value={dari} aria-describedby={describedBy} aria-invalid={invalid} onChange={(e) => ubah("dari", e.target.value)} />
              )}
            </Field>
            <Field label="Sampai tanggal">
              {({ id }) => <Input id={id} type="date" max={hariIni()} value={sampai} onChange={(e) => ubah("sampai", e.target.value)} />}
            </Field>
          </div>
        )}

        <div role="group" aria-label="Saring menurut jenis" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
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

        <div className="mt-4" aria-busy={q.isFetching}>
          {q.isPending ? (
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
          ) : terbalik ? null : hari.length === 0 ? (
            <div className="rounded-card border border-line bg-surface">
              <EmptyState
                icon={<History className="size-6" aria-hidden />}
                text={adaFilter ? "Coba periode lain atau pilih jenis Semua." : "Catatan pembelian, produksi, penjualan, dan biaya akan muncul di sini."}
                action={
                  adaFilter ? (
                    <Button variant="secondary" onClick={hapusFilter}>
                      Hapus filter
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div className={cn("flex flex-col gap-6 transition-opacity", q.isFetching && !q.isFetchingNextPage && "opacity-60")}>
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

              {q.isFetchNextPageError && <ErrorState title="Lanjutan riwayat belum bisa dimuat" onRetry={() => q.fetchNextPage()} className="py-4" />}
              {q.hasNextPage && !q.isFetchNextPageError && (
                <Button variant="secondary" block loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
                  {q.isFetchingNextPage ? "Memuat…" : "Tampilkan lebih banyak"}
                </Button>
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
