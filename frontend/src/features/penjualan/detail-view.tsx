"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Pencil } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { TombolHapus } from "@/components/ui/tombol-hapus";
import { useToast } from "@/components/ui/toast";
import { UnduhPdf } from "@/components/ui/unduh-pdf";
import { endpoints } from "@/lib/api/endpoints";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { formatKg, formatRupiah, formatTanggalPanjang } from "@/lib/format";
import { usePabrikNama } from "@/features/master/hooks";
import type { PenjualanDetail } from "@/types/contract";
import { useHapusPenjualan, usePenjualan } from "./hooks";

export function PenjualanDetailView({ id }: { id: string }) {
  const q = usePenjualan(id);
  const namaPabrik = usePabrikNama();
  const params = useSearchParams();
  const baru = params.get("baru") === "1";
  const sisa = Number(params.get("sisa") ?? NaN);
  const j = q.data;
  const notFound = q.error instanceof ApiError && q.error.status === 404;

  return (
    <>
      <PageHeader title={`Penjualan No. ${id}`} backHref="/penjualan" narrow />
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-10 lg:px-8">
        {q.isPending ? (
          <Skeleton className="h-64 rounded-card" />
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState
              notFound={notFound}
              text={notFound ? "Penjualan ini tidak ada atau sudah dihapus." : undefined}
              onRetry={notFound ? undefined : () => q.refetch()}
            />
          </div>
        ) : j ? (
          <>
            {baru && (
              <div role="status" className="mb-5 flex gap-3 rounded-card border border-brand/25 bg-brand-tint p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold text-ink">Penjualan tersimpan</p>
                  {Number.isFinite(sisa) && <p className="num text-sm text-ink">Sisa stok Padi PK {formatKg(sisa)}.</p>}
                </div>
              </div>
            )}

            <section aria-label="Ringkasan penjualan" className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
              <p className="text-sm text-ink-2">Total penjualan</p>
              <p className="num mt-0.5 text-3xl font-bold tracking-tight text-ink">{formatRupiah(j.total_penjualan)}</p>
              <dl className="mt-4 divide-y divide-line border-t border-line">
                <Baris label="Pabrik" nilai={namaPabrik(j.pabrik_id)} />
                <Baris label="Tanggal" nilai={formatTanggalPanjang(j.tanggal)} />
                <Baris label="Berat Padi PK" nilai={formatKg(j.berat_pk)} />
                <Baris label="Harga per kg" nilai={formatRupiah(j.harga_per_kg)} />
                {j.catatan ? <Baris label="Catatan" nilai={j.catatan} /> : null}
              </dl>
            </section>

            <AksiPenjualan j={j} />

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Link href="/penjualan/baru" className={buttonClasses({ block: true })}>
                Catat penjualan lagi
              </Link>
              <Link href="/stok" className={buttonClasses({ variant: "secondary", block: true })}>
                Lihat stok
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}

function Baris({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-ink-2">{label}</dt>
      <dd className="num min-w-0 text-right font-semibold break-words text-ink">{nilai}</dd>
    </div>
  );
}

/** Dokumen (§23) dan ubah/hapus (§6.6) untuk satu penjualan. */
function AksiPenjualan({ j }: { j: PenjualanDetail }) {
  const router = useRouter();
  const toast = useToast();
  const hapus = useHapusPenjualan(j.id);
  return (
    <section aria-label="Aksi penjualan" className="mt-5 flex flex-col gap-2.5">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <UnduhPdf path={endpoints.invoicePenjualan(j.id)} label="Invoice (PDF)" namaFile={`invoice-${j.id}.pdf`} />
        <UnduhPdf path={endpoints.suratJalan(j.id)} label="Surat jalan (PDF)" namaFile={`surat-jalan-${j.id}.pdf`} />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Link href={`/penjualan/${j.id}/ubah`} className={buttonClasses({ variant: "secondary" })}>
          <Pencil className="size-5" aria-hidden /> Ubah
        </Link>
        <TombolHapus
          judul={`Hapus penjualan No. ${j.id}?`}
          dampak={<p>Stok Padi PK bertambah lagi {formatKg(j.berat_pk)}.</p>}
          jalankan={() => hapus.mutateAsync()}
          onSelesai={() => {
            toast("success", `Penjualan No. ${j.id} dihapus. Stok Padi PK dikembalikan.`);
            router.replace("/penjualan");
          }}
        />
      </div>
    </section>
  );
}
