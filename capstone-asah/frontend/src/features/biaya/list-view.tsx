"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, Receipt } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { NavigasiHalaman, UkuranHalaman } from "@/components/ui/pagination";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import { periodeOptions, rentangPeriode, type Periode } from "@/features/dashboard/hooks";
import { formatRupiah, formatTanggal, hariIni, parseTanggal, toTanggalApi } from "@/lib/format";
import type { BiayaOperasional } from "@/types/contract";
import { useBiayaList } from "./hooks";
import { JENIS_BIAYA, labelJenis } from "./jenis";

type Bulan = { key: string; label: string; items: BiayaOperasional[]; rp: number };
type PeriodeBiaya = Periode | "semua" | "custom";
const OPSI_PERIODE: { value: PeriodeBiaya; label: string }[] = [
  ...periodeOptions,
  { value: "semua", label: "Semua" },
  { value: "custom", label: "Custom" },
];

function kelompokBulan(list: BiayaOperasional[]): Bulan[] {
  const map = new Map<string, Bulan>();
  for (const b of list) {
    const key = b.tanggal.slice(0, 7);
    let g = map.get(key);
    if (!g) {
      g = { key, label: format(parseTanggal(b.tanggal), "MMMM yyyy", { locale: localeId }), items: [], rp: 0 };
      map.set(key, g);
    }
    g.items.push(b);
    g.rp += b.jumlah;
  }
  return [...map.values()];
}

/** Kontrak §20 belum punya GET /biaya-operasional/{id}, jadi baris tidak membuka halaman detail. */
export function BiayaListView() {
  const q = useBiayaList();
  const [periode, setPeriode] = useState<PeriodeBiaya>("semua");
  const [dariCustom, setDariCustom] = useState("");
  const [sampaiCustom, setSampaiCustom] = useState("");
  const [jenis, setJenis] = useState("");
  const [ukuranHalaman, setUkuranHalaman] = useState(10);
  const [halamanDipilih, setHalaman] = useState(1);
  const awalDaftar = useRef<HTMLDivElement>(null);

  const semua = q.data ?? [];
  const jenisTersedia = new Set([...JENIS_BIAYA.map((j) => j.value), ...semua.map((b) => b.jenis_biaya)]);
  const custom = periode === "custom";
  const hariIniApi = hariIni();
  const belumLengkap = custom && (!dariCustom || !sampaiCustom);
  const terbalik = custom && !!sampaiCustom && dariCustom > sampaiCustom;
  const tanggalMendatang = custom && (dariCustom > hariIniApi || sampaiCustom > hariIniApi);
  const siap = !belumLengkap && !terbalik && !tanggalMendatang;
  const preset = periode === "semua" || custom ? undefined : rentangPeriode(periode);
  const dari = preset ? toTanggalApi(preset.mulai) : custom ? dariCustom : "";
  const sampai = preset ? toTanggalApi(preset.akhir) : custom ? sampaiCustom : "";
  const tersaring = siap
    ? semua.filter((b) => (!jenis || b.jenis_biaya === jenis) && (!dari || b.tanggal >= dari) && (!sampai || b.tanggal <= sampai))
    : [];
  const adaFilter = periode !== "semua" || jenis !== "";
  const jumlahHalaman = Math.max(1, Math.ceil(tersaring.length / ukuranHalaman));
  const halaman = Math.min(halamanDipilih, jumlahHalaman);
  const mulai = (halaman - 1) * ukuranHalaman;
  const akhir = mulai + ukuranHalaman;
  const bulanTampil: Bulan[] = [];
  let posisi = 0;
  for (const g of kelompokBulan(tersaring)) {
    const items = g.items.slice(Math.max(0, mulai - posisi), Math.max(0, akhir - posisi));
    posisi += g.items.length;
    if (items.length) bulanTampil.push({ ...g, items });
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
        title="Biaya Operasional"
        description={q.data ? `${q.data.length} biaya tercatat` : undefined}
        actions={
          <span className="hidden lg:block">
            <Link href="/biaya/baru" className={buttonClasses({ size: "sm" })}>
              <Plus className="size-4" aria-hidden /> Catat Biaya
            </Link>
          </span>
        }
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:px-8 lg:pb-10">
        <div className="mb-4 flex flex-col gap-3">
          <div className="rounded-card bg-brand">
            <Segmented
              label="Periode biaya"
              tone="onBrand"
              value={periode}
              options={OPSI_PERIODE}
              className="[grid-template-columns:repeat(3,minmax(0,1fr))]! sm:[grid-template-columns:repeat(6,minmax(0,1fr))]!"
              onChange={(pilihan) => {
                if (pilihan === periode) return;
                setPeriode(pilihan);
                setHalaman(1);
              }}
            />
          </div>
          {custom && (
            <div className="grid gap-3 min-[360px]:grid-cols-2 sm:max-w-lg">
              <Field label="Dari tanggal" className="min-w-0" error={dariCustom > hariIniApi ? "Tanggal tidak boleh di masa depan." : undefined}>
                {({ id, describedBy, invalid }) => (
                  <Input id={id} type="date" className="min-w-0" max={hariIniApi} value={dariCustom} aria-describedby={describedBy} aria-invalid={invalid}
                    onChange={(e) => { setDariCustom(e.target.value); setHalaman(1); }}
                  />
                )}
              </Field>
              <Field label="Sampai tanggal" className="min-w-0" error={sampaiCustom > hariIniApi ? "Tanggal tidak boleh di masa depan." : terbalik ? "Pilih tanggal yang sama atau setelah tanggal mulai." : undefined}>
                {({ id, describedBy, invalid }) => (
                  <Input id={id} type="date" className="min-w-0" min={dariCustom || undefined} max={hariIniApi} value={sampaiCustom} aria-describedby={describedBy} aria-invalid={invalid}
                    onChange={(e) => { setSampaiCustom(e.target.value); setHalaman(1); }}
                  />
                )}
              </Field>
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field label="Jenis biaya" className="min-w-0 sm:w-64">
              {({ id }) => (
                <Select id={id} value={jenis} onChange={(e) => { setJenis(e.target.value); setHalaman(1); }}>
                  <option value="">Semua jenis biaya</option>
                  {[...jenisTersedia].map((nilai) => <option key={nilai} value={nilai}>{labelJenis(nilai)}</option>)}
                </Select>
              )}
            </Field>
            <UkuranHalaman value={ukuranHalaman} onChange={(ukuran) => {
              setUkuranHalaman(ukuran);
              setHalaman(1);
            }} />
          </div>
        </div>
        {q.isPending ? (
          <Skeleton className="h-64 rounded-card" />
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : !siap ? (
          belumLengkap && <p className="text-sm text-ink-2">Isi tanggal awal dan akhir untuk melihat biaya.</p>
        ) : tersaring.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Receipt className="size-6" aria-hidden />}
              text={adaFilter ? "Tidak ada biaya yang cocok dengan filter ini." : "Belum ada biaya yang dicatat."}
              action={
                adaFilter ? (
                  <Button variant="danger-ghost" onClick={() => { setPeriode("semua"); setJenis(""); setHalaman(1); }}>
                    Hapus filter
                  </Button>
                ) : (
                  <Link href="/biaya/baru" className={buttonClasses()}>
                    <Plus className="size-5" aria-hidden /> Catat biaya pertama
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <div ref={awalDaftar} tabIndex={-1} className="flex scroll-mt-20 flex-col gap-6">
            {bulanTampil.map((g) => (
              <section key={g.key} aria-labelledby={`b-${g.key}`}>
                <div className="sticky top-16 z-10 -mx-4 flex flex-wrap items-baseline justify-between gap-x-3 bg-bg/95 px-4 py-2 backdrop-blur-sm lg:mx-0 lg:px-0">
                  <h2 id={`b-${g.key}`} className="text-base font-bold text-ink capitalize">
                    {g.label}
                  </h2>
                  <p className="num text-sm text-ink-2">{adaFilter ? "Total hasil filter" : "Total"} {formatRupiah(g.rp)}</p>
                </div>
                <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {g.items.map((b) => (
                    <li key={b.id} className="flex min-h-16 items-center gap-3 px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-semibold text-ink">{labelJenis(b.jenis_biaya)}</span>
                        <span className="block truncate text-sm text-ink-2">
                          <span className="num">{formatTanggal(b.tanggal)}</span>
                          {b.keterangan ? ` · ${b.keterangan}` : null}
                        </span>
                      </span>
                      <span className="num shrink-0 text-right text-base font-bold text-ink">{formatRupiah(b.jumlah)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {jumlahHalaman > 1 && (
              <NavigasiHalaman label="Halaman daftar biaya operasional" halaman={halaman} jumlahHalaman={jumlahHalaman} pindah={pindahHalaman} />
            )}
          </div>
        )}
      </div>
      <StickyAction>
        <Link href="/biaya/baru" className={buttonClasses({ block: true })}>
          <Plus className="size-5" aria-hidden /> Catat Biaya
        </Link>
      </StickyAction>
    </>
  );
}
