"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ChevronRight, Pencil, Plus } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { TombolHapus } from "@/components/ui/tombol-hapus";
import { useToast } from "@/components/ui/toast";
import { UnduhPdf } from "@/components/ui/unduh-pdf";
import { endpoints } from "@/lib/api/endpoints";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { formatKg, formatRupiah, formatTanggalPanjang } from "@/lib/format";
import { usePengepulNama } from "@/features/master/hooks";
import { kodeLot } from "@/features/lot/status";
import type { PembelianDetail } from "@/types/contract";
import { useHapusPembelian, usePembelian } from "./hooks";

export function PembelianDetailView({ id }: { id: string }) {
  const q = usePembelian(id);
  const baru = useSearchParams().get("baru") === "1";
  const nama = usePengepulNama();
  const p = q.data;

  return (
    <>
      <PageHeader title={`Nota pembelian No. ${id}`} description={p ? formatTanggalPanjang(p.tanggal) : undefined} backHref="/pembelian" narrow />
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-10 lg:px-8">
        {q.isPending ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-36 rounded-card" />
            <Skeleton className="h-48 rounded-card" />
          </div>
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState
              notFound={q.error instanceof ApiError && q.error.status === 404}
              text={q.error instanceof ApiError && q.error.status === 404 ? `Nota No. ${id} tidak ada atau sudah dihapus.` : undefined}
              onRetry={q.error instanceof ApiError && q.error.status === 404 ? undefined : () => q.refetch()}
            />
          </div>
        ) : p ? (
          <>
            {baru && (
              <div role="status" className="mb-5 flex gap-3 rounded-card border border-brand/25 bg-brand-tint p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold text-ink">Pembelian tersimpan</p>
                  <p className="text-sm text-ink">
                    {p.lots.length} lot gabah terbentuk dan siap dimasukkan ke pengeringan.
                  </p>
                </div>
              </div>
            )}

            <section className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5" aria-label="Ringkasan nota">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={p.tipe_nota === "gabungan" ? "brand" : "neutral"}>
                  Nota {p.tipe_nota === "gabungan" ? "gabungan" : "tunggal"}
                </Badge>
                <span className="text-sm text-ink-2">{p.lots.length} pengepul</span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm text-ink-2">Total berat gabah</dt>
                  <dd className="num mt-0.5 text-xl font-bold text-ink">{formatKg(p.total_berat_gabah)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-2">Total pembelian</dt>
                  <dd className="num mt-0.5 text-xl font-bold text-ink">{formatRupiah(p.total_pembelian)}</dd>
                </div>
              </dl>
              {p.catatan ? <p className="mt-4 border-t border-line pt-3 text-base text-ink">{p.catatan}</p> : null}
            </section>

            <h2 className="mt-7 mb-2 text-lg font-bold text-ink">Lot dari nota ini</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {p.lots.map((l) => (
                <li key={l.id}>
                  <Link href={`/lot/${l.id}`} className="flex items-start gap-3 px-4 py-3.5 hover:bg-bg">
                  <span className="num mt-0.5 shrink-0 rounded-[6px] bg-bg px-2 py-1 text-sm font-bold text-ink">{kodeLot(l.id)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{nama(l.pengepul_id)}</p>
                    <p className="num text-sm text-ink-2">{formatKg(l.berat_gabah)}</p>
                    <p className="num text-sm text-ink-2">{formatRupiah(l.harga_per_kg)} per kg</p>
                  </div>
                  <p className="num shrink-0 text-base font-bold text-ink">{formatRupiah(l.total_harga)}</p>
                  <ChevronRight className="mt-0.5 size-5 shrink-0 text-ink-3" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>

            <AksiPembelian p={p} />

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Link href="/pembelian/baru" className={buttonClasses({ block: true })}>
                <Plus className="size-5" aria-hidden /> Catat pembelian lain
              </Link>
              <Link href="/pembelian" className={buttonClasses({ variant: "secondary", block: true })}>
                Ke daftar pembelian
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}

/** Dokumen (§23) dan ubah/hapus (§6.6) untuk satu nota. */
function AksiPembelian({ p }: { p: PembelianDetail }) {
  const router = useRouter();
  const toast = useToast();
  const hapus = useHapusPembelian(p.id);
  return (
    <section aria-label="Aksi nota" className="mt-7 flex flex-col gap-2.5">
      <UnduhPdf path={endpoints.notaPembelian(p.id)} label="Nota pembelian (PDF)" namaFile={`nota-pembelian-${p.id}.pdf`} />
      <div className="grid grid-cols-2 gap-2.5">
        <Link href={`/pembelian/${p.id}/ubah`} className={buttonClasses({ variant: "secondary" })}>
          <Pencil className="size-5" aria-hidden /> Ubah
        </Link>
        <TombolHapus
          judul={`Hapus nota No. ${p.id}?`}
          dampak={
            <>
              <p>
                {p.lots.length} lot ({formatKg(p.total_berat_gabah)}) dari nota ini ikut terhapus.
              </p>
              <p className="mt-2 text-sm text-ink-2">Jika gabah sudah masuk pengeringan, maka penghapusan akan ditolak.</p>
            </>
          }
          jalankan={() => hapus.mutateAsync()}
          onSelesai={() => {
            toast("success", `Nota No. ${p.id} dihapus.`);
            router.replace("/pembelian");
          }}
        />
      </div>
    </section>
  );
}
