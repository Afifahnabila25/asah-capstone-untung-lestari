"use client";
import Link from "next/link";
import { Check, ChevronRight, Wind } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { formatKg, formatTanggal, formatTanggalPanjang } from "@/lib/format";
import { usePengepulList, usePengepulNama } from "@/features/master/hooks";
import type { RiwayatStatus } from "@/types/contract";
import { useLot, useRiwayatLot } from "./hooks";
import { StatusBadge } from "./status-badge";
import { TAHAP, infoStatus, kodeLot, normalStatus } from "./status";

export function LotDetailView({ id }: { id: string }) {
  const q = useLot(id);
  const nama = usePengepulNama();
  const pengepul = usePengepulList();
  const l = q.data;
  const notFound = q.error instanceof ApiError && q.error.status === 404;
  const judul = `Lot ${/^\d+$/.test(id) ? kodeLot(Number(id)) : id}`;

  return (
    <>
      <PageHeader
        title={judul}
        description={l && !pengepul.isPending ? `${nama(l.pengepul_id)} · masuk ${formatTanggal(l.tanggal_masuk)}` : undefined}
        backHref="/lot"
        narrow
      />
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-10 lg:px-8">
        {q.isPending || pengepul.isPending ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-44 rounded-card" />
            <Skeleton className="h-64 rounded-card" />
          </div>
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState
              notFound={notFound}
              text={notFound ? `${judul} tidak ada atau sudah dihapus.` : undefined}
              onRetry={notFound ? undefined : () => q.refetch()}
              className={notFound ? "pb-4" : undefined}
            />
            {notFound && (
              <div className="flex justify-center px-6 pb-10">
                <Link href="/lot" className={buttonClasses({ variant: "secondary" })}>
                  Lihat semua lot
                </Link>
              </div>
            )}
          </div>
        ) : l ? (
          <>
            <section aria-label="Ringkasan lot" className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
              <RingkasBerat awal={l.berat_awal} tersedia={l.berat_tersedia} status={l.status} />
              <Link
                href={`/pembelian/${l.pembelian_id}`}
                className="-mx-2 mt-3 flex min-h-11 items-center justify-between rounded-control px-2 font-semibold text-brand hover:bg-brand-tint"
              >
                Dari nota pembelian No. {l.pembelian_id}
                <ChevronRight className="size-5" aria-hidden />
              </Link>
            </section>

            {l.berat_tersedia > 0 && (
              <Link href={`/produksi/pengeringan/baru?lot=${l.id}`} className={buttonClasses({ block: true }) + " mt-5"}>
                <Wind className="size-5" aria-hidden /> Masukkan ke pengeringan
              </Link>
            )}

            <Perjalanan id={id} statusSekarang={l.status} />
          </>
        ) : null}
      </div>
    </>
  );
}

/**
 * Satu angka utama saja. Rincian tiga berat hanya muncul bila lot sudah diproses sebagian;
 * pengepul dan tanggal masuk sudah ada di subjudul, jadi tidak diulang di sini.
 */
function RingkasBerat({ awal, tersedia, status }: { awal: number; tersedia: number; status: string }) {
  const diproses = Math.max(0, awal - tersedia);
  const sebagian = diproses > 0 && tersedia > 0;
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {tersedia <= 0 ? (
            <>
              <p className="text-xl font-bold tracking-tight text-ink">Semua sudah diproses</p>
              <p className="num mt-0.5 text-sm text-ink-2">dari {formatKg(awal)} gabah</p>
            </>
          ) : (
            <>
              <p className="text-sm text-ink-2">Belum diproses</p>
              <p className="num mt-0.5 text-3xl font-bold tracking-tight text-ink">{formatKg(tersedia)}</p>
              {!sebagian && <p className="mt-0.5 text-sm text-ink-2">Seluruh gabah lot ini masih utuh</p>}
            </>
          )}
        </div>
        <StatusBadge status={status} />
      </div>
      {sebagian && (
        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4">
          <div>
            <dt className="text-sm text-ink-2">Berat awal</dt>
            <dd className="num mt-0.5 text-lg font-semibold text-ink">{formatKg(awal)}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-2">Sudah diproses</dt>
            <dd className="num mt-0.5 text-lg font-semibold text-ink">{formatKg(diproses)}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

/** Timeline 4 tahap lot dari GET /riwayat/lot/{id}. Gagal muat tidak mengganggu ringkasan. */
function Perjalanan({ id, statusSekarang }: { id: string; statusSekarang: string }) {
  const r = useRiwayatLot(id);
  return (
    <section aria-labelledby="perjalanan" className="mt-7">
      <h2 id="perjalanan" className="mb-2 text-lg font-bold text-ink">
        Perjalanan lot
      </h2>
      <div className="rounded-card border border-line bg-surface p-4 sm:p-5">
        {r.isPending ? (
          <div className="flex flex-col gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-2/3" />
            ))}
          </div>
        ) : r.isError ? (
          <ErrorState title="Riwayat belum bisa dimuat" onRetry={() => r.refetch()} className="py-6" />
        ) : (
          <Timeline riwayat={r.data.riwayat} statusSekarang={statusSekarang} />
        )}
      </div>
    </section>
  );
}

type Langkah = { key: string; label: string; ket?: string; tanggal?: string; keadaan: "lewat" | "sekarang" | "belum" };

function susunLangkah(riwayat: RiwayatStatus[], statusSekarang: string): Langkah[] {
  const tanggalPer = new Map<string, string>();
  for (const r of riwayat) tanggalPer.set(normalStatus(r.status), r.tanggal);
  const sekarang = normalStatus(statusSekarang);
  const idxSekarang = TAHAP.findIndex((t) => t.key === sekarang);
  const langkah: Langkah[] = TAHAP.map((t, i) => ({
    key: t.key,
    label: t.label,
    ket: t.keterangan,
    tanggal: tanggalPer.get(t.key),
    keadaan:
      t.key === sekarang && sekarang !== "selesai" ? "sekarang" : t.key === sekarang ? "lewat" : tanggalPer.has(t.key) || (idxSekarang >= 0 && i < idxSekarang) ? "lewat" : "belum",
  }));
  // Status di luar 4 tahap (mis. ditahan) tetap tampil, disisipkan sesuai tanggal.
  const lain = riwayat.filter((r) => !TAHAP.some((t) => t.key === normalStatus(r.status)));
  for (const r of lain) {
    const k = normalStatus(r.status);
    langkah.push({ key: `${k}-${r.tanggal}`, label: infoStatus(r.status).label, tanggal: r.tanggal, keadaan: k === sekarang ? "sekarang" : "lewat" });
  }
  return langkah.sort((a, b) => {
    if (a.tanggal && b.tanggal) return a.tanggal.localeCompare(b.tanggal);
    if (a.tanggal) return -1;
    if (b.tanggal) return 1;
    return 0;
  });
}

function Timeline({ riwayat, statusSekarang }: { riwayat: RiwayatStatus[]; statusSekarang: string }) {
  const langkah = susunLangkah(riwayat, statusSekarang);
  return (
    <ol className="flex flex-col">
      {langkah.map((s, i) => {
        const akhir = i === langkah.length - 1;
        return (
          <li key={s.key} className="relative flex gap-3.5 pb-5 last:pb-0" aria-current={s.keadaan === "sekarang" ? "step" : undefined}>
            {!akhir && (
              <span
                aria-hidden
                className={cn("absolute top-8 bottom-0 left-[15px] w-0.5", s.keadaan === "lewat" ? "bg-brand" : "bg-line")}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2",
                s.keadaan === "lewat" && "border-brand bg-brand text-on-brand",
                s.keadaan === "sekarang" && "border-brand bg-brand-tint text-brand",
                s.keadaan === "belum" && "border-line-strong bg-surface text-ink-3",
              )}
            >
              {s.keadaan === "lewat" ? (
                <Check className="size-4" strokeWidth={3} />
              ) : s.keadaan === "sekarang" ? (
                <span className="size-2.5 rounded-full bg-current" />
              ) : null}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn("font-semibold", s.keadaan === "belum" ? "text-ink-2" : "text-ink")}>
                {s.label}
                {s.keadaan === "sekarang" && <span className="ml-2 text-sm font-semibold text-brand">sekarang</span>}
              </p>
              <p className="text-sm text-ink-2">
                {s.tanggal ? formatTanggalPanjang(s.tanggal) : s.keadaan === "belum" ? "Belum" : s.ket}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
