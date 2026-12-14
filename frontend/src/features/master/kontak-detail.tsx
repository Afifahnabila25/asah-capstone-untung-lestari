"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { TombolHapus } from "@/components/ui/tombol-hapus";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { useHapusKontak, useKontak, type JenisKontak } from "./hooks";
import { KontakFormSheet } from "./kontak-form";
import { LABEL_KONTAK, nomorTel } from "./kontak";

export function KontakDetailView({ jenis, id }: { jenis: JenisKontak; id: string }) {
  const L = LABEL_KONTAK[jenis];
  const router = useRouter();
  const toast = useToast();
  const q = useKontak(jenis, id);
  const hapus = useHapusKontak(jenis);
  const [ubah, setUbah] = useState(false);
  const k = q.data;
  const notFound = q.error instanceof ApiError && q.error.status === 404;

  return (
    <>
      <PageHeader title={k?.nama ?? L.judul} description={k ? L.judul : undefined} backHref={`/${jenis}`} narrow />
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-10 lg:px-8">
        {q.isPending ? (
          <Skeleton className="h-48 rounded-card" />
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState
              notFound={notFound}
              text={notFound ? `Data ${L.satu} ini tidak ada atau sudah dihapus.` : undefined}
              onRetry={notFound ? undefined : () => q.refetch()}
            />
            {notFound && (
              <div className="flex justify-center px-6 pb-10">
                <Link href={`/${jenis}`} className={buttonClasses({ variant: "secondary" })}>
                  Lihat semua {L.satu}
                </Link>
              </div>
            )}
          </div>
        ) : k ? (
          <>
            <section aria-label={`Data ${L.satu}`} className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-xl font-bold break-words text-ink">{k.nama}</p>
                {"status" in k && k.status ? <Badge tone={k.status === "aktif" ? "brand" : "neutral"}>{k.status}</Badge> : null}
              </div>
              <dl className="mt-4 divide-y divide-line border-t border-line">
                <Baris label="Alamat" nilai={k.alamat || "Belum diisi"} />
                <Baris label="No. telepon" nilai={k.no_telepon || "Belum diisi"} />
              </dl>
            </section>

            <div className="mt-5 flex flex-col gap-2.5">
              {k.no_telepon && (
                <a href={`tel:${nomorTel(k.no_telepon)}`} className={buttonClasses({ block: true })}>
                  <Phone className="size-5" aria-hidden /> Telepon {k.nama}
                </a>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="secondary" icon={<Pencil className="size-5" aria-hidden />} onClick={() => setUbah(true)}>
                  Ubah
                </Button>
                <TombolHapus
                  judul={`Hapus ${k.nama}?`}
                  dampak={
                    <>
                      <p>{k.nama} tidak bisa dipilih lagi di form {jenis === "pengepul" ? "pembelian" : "penjualan"}.</p>
                      <p className="mt-2 text-sm text-ink-2">
                        Kalau sudah ada {jenis === "pengepul" ? "pembelian" : "penjualan"} yang mencatat {L.satu} ini, penghapusan akan ditolak.
                      </p>
                    </>
                  }
                  jalankan={() => hapus.mutateAsync(k.id)}
                  onSelesai={() => {
                    toast("success", `${k.nama} dihapus.`);
                    router.replace(`/${jenis}`);
                  }}
                />
              </div>
            </div>
            <KontakFormSheet jenis={jenis} open={ubah} onClose={() => setUbah(false)} awal={k} />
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
      <dd className="min-w-0 text-right font-semibold break-words text-ink">{nilai}</dd>
    </div>
  );
}
