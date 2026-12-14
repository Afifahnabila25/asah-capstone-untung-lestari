"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ChevronRight, Factory, Plus, Wind } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import { formatKg, formatTanggal } from "@/lib/format";
import { useLotList } from "@/features/lot/hooks";
import type { HasilProduksi, KloterRingkas } from "@/types/contract";
import { useHasilList, useKloterList } from "./hooks";
import { JENIS, berlangsung, isJenis, kodeKloter, type Jenis } from "./jenis";

export function ProduksiListView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get("tahap");
  const jenis: Jenis = isJenis(raw) ? raw : "pengeringan";

  const kering = useKloterList("pengeringan");
  const giling = useKloterList("penggilingan");
  const q = jenis === "pengeringan" ? kering : giling;
  const hasil = useHasilList();

  function setJenis(j: Jenis) {
    const p = new URLSearchParams(params);
    if (j === "pengeringan") p.delete("tahap");
    else p.set("tahap", j);
    router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
  }

  const jalanKering = (kering.data ?? []).filter((k) => berlangsung(k.status)).length;
  const jalanGiling = (giling.data ?? []).filter((k) => berlangsung(k.status)).length;
  const ringkasan =
    kering.data && giling.data
      ? [jalanKering && `${jalanKering} kloter dikeringkan`, jalanGiling && `${jalanGiling} menunggu hasil`].filter(Boolean).join(" · ") ||
        "Tidak ada kloter berjalan"
      : undefined;

  const list = q.data ?? [];
  const jalan = list.filter((k) => berlangsung(k.status));
  const lain = list.filter((k) => !berlangsung(k.status));
  // Hasil beras hanya milik kloter penggilingan (§17); id kloter pengeringan bisa sama angkanya.
  const hasilPer = new Map(jenis === "penggilingan" ? (hasil.data ?? []).map((h) => [h.kloter_penggilingan_id, h]) : []);
  const baru = jenis === "pengeringan" ? "/produksi/pengeringan/baru" : "/produksi/penggilingan/baru";

  return (
    <>
      <PageHeader
        title="Pengeringan & Giling"
        description={ringkasan}
        actions={
          <span className="hidden lg:block">
            <Link href={baru} className={buttonClasses({ size: "sm" })}>
              <Plus className="size-4" aria-hidden /> {JENIS[jenis].mulai}
            </Link>
          </span>
        }
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:px-8 lg:pb-10">
        <Segmented
          label="Tahap produksi"
          value={jenis}
          onChange={setJenis}
          options={[
            { value: "pengeringan", label: "Pengeringan" },
            { value: "penggilingan", label: "Penggilingan" },
          ]}
          className="lg:max-w-sm"
        />

        <Antrean jenis={jenis} />

        {q.isPending ? (
          <div className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex justify-between border-b border-line px-4 py-4 last:border-0">
                <Skeleton className="h-10 w-40" />
                <Skeleton className="h-10 w-24" />
              </div>
            ))}
          </div>
        ) : q.isError ? (
          <div className="mt-6 rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : list.length === 0 ? (
          <div className="mt-6 rounded-card border border-line bg-surface">
            <EmptyState
              icon={jenis === "pengeringan" ? <Wind className="size-6" aria-hidden /> : <Factory className="size-6" aria-hidden />}
              title={`Belum ada kloter ${JENIS[jenis].label.toLowerCase()}.`}
              text={
                jenis === "pengeringan"
                  ? "Kloter pengeringan mengumpulkan gabah dari satu atau beberapa lot yang dikeringkan bersama."
                  : "Kloter penggilingan mengambil gabah yang sudah kering. Hasil beras dicatat per kloter."
              }
            />
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {jalan.length > 0 && (
              <Kelompok judul={jenis === "pengeringan" ? "Sedang dikeringkan" : "Menunggu hasil beras"} n={jalan.length}>
                {jalan.map((k) => (
                  <KloterRow key={k.id} jenis={jenis} k={k} hasil={hasilPer.get(k.id)} />
                ))}
              </Kelompok>
            )}
            {lain.length > 0 && (
              <Kelompok judul="Selesai" n={lain.length}>
                {lain.map((k) => (
                  <KloterRow key={k.id} jenis={jenis} k={k} hasil={hasilPer.get(k.id)} />
                ))}
              </Kelompok>
            )}
          </div>
        )}
      </div>
      <StickyAction>
        <Link href={baru} className={buttonClasses({ block: true })}>
          <Plus className="size-5" aria-hidden /> {JENIS[jenis].mulai}
        </Link>
      </StickyAction>
    </>
  );
}

function Kelompok({ judul, n, children }: { judul: string; n: number; children: ReactNode }) {
  const id = `k-${judul.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 text-base font-bold text-ink">
        {judul} <span className="num font-semibold text-ink-2">{n}</span>
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">{children}</ul>
    </section>
  );
}

/**
 * Satu baris "yang bisa dikerjakan berikutnya": gabah yang menunggu masuk tahap ini.
 * Pengeringan: lot yang masih punya berat belum diproses. Penggilingan: kloter kering yang masih berjalan.
 */
function Antrean({ jenis }: { jenis: Jenis }) {
  const lot = useLotList();
  const kering = useKloterList("pengeringan");

  let n = 0;
  let kg = 0;
  let satuan = "";
  let teks = "";
  let siap = false;
  if (jenis === "pengeringan") {
    const tunggu = (lot.data ?? []).filter((l) => l.berat_tersedia > 0);
    n = tunggu.length;
    kg = tunggu.reduce((s, l) => s + l.berat_tersedia, 0);
    satuan = "lot";
    teks = "Gabah menunggu dikeringkan";
    siap = lot.isSuccess;
  } else {
    const tunggu = (kering.data ?? []).filter((k) => berlangsung(k.status));
    n = tunggu.length;
    kg = tunggu.reduce((s, k) => s + k.total_berat_gabah, 0);
    satuan = "kloter kering";
    teks = "Gabah siap digiling";
    siap = kering.isSuccess;
  }

  if (!siap) return <Skeleton className="mt-4 h-[72px] rounded-card" />;

  const href = jenis === "pengeringan" ? "/produksi/pengeringan/baru" : "/produksi/penggilingan/baru";
  if (n === 0) {
    return (
      <p className="mt-4 flex min-h-[72px] items-center gap-3 rounded-card border border-line bg-surface px-4 py-3 text-ink-2">
        <CheckCircle2 className="size-5 shrink-0 text-ink-3" aria-hidden />
        {jenis === "pengeringan"
          ? "Semua gabah yang dibeli sudah masuk pengeringan."
          : "Tidak ada gabah kering yang menunggu digiling."}
      </p>
    );
  }
  return (
    <Link
      href={href}
      className="mt-4 flex min-h-[72px] items-center gap-3 rounded-card border border-brand/25 bg-brand-tint px-4 py-3 hover:border-brand/50"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-brand">
        {jenis === "pengeringan" ? <Wind className="size-5" aria-hidden /> : <Factory className="size-5" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-ink">{teks}</span>
        <span className="num block text-lg font-bold text-ink">
          {formatKg(kg)} <span className="text-base font-semibold text-ink-2">· {n} {satuan}</span>
        </span>
      </span>
      <span className="hidden shrink-0 text-sm font-semibold text-brand sm:block">{JENIS[jenis].mulai}</span>
      <ChevronRight className="size-5 shrink-0 text-brand" aria-hidden />
    </Link>
  );
}

/** Status sudah tertulis di judul kelompok, jadi baris tidak mengulang badge. */
function KloterRow({ jenis, k, hasil }: { jenis: Jenis; k: KloterRingkas; hasil?: HasilProduksi }) {
  return (
    <li>
      <Link href={`/produksi/${jenis}/${k.id}`} className="flex min-h-18 items-center gap-3 px-4 py-3 hover:bg-bg">
        <span className="min-w-0 flex-1">
          <span className="num inline-block rounded-[6px] bg-bg px-2 py-0.5 text-sm font-bold text-ink">{kodeKloter(jenis, k.id)}</span>
          <span className="num mt-1 block text-sm text-ink-2">
            <span className="whitespace-nowrap">Mulai {formatTanggal(k.tanggal_mulai)}</span> · <span className="whitespace-nowrap">{k.jumlah_lot} lot</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="num block text-base font-bold text-ink">{formatKg(k.total_berat_gabah)}</span>
          <span className="num block text-sm text-ink-2">{hasil ? `jadi ${formatKg(hasil.berat_beras)} beras` : "gabah"}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
      </Link>
    </li>
  );
}
