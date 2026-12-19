"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, Wheat } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { NavigasiHalaman, UkuranHalaman } from "@/components/ui/pagination";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import { periodeOptions, rentangPeriode, type Periode } from "@/features/dashboard/hooks";
import { formatKg, formatRupiah, hariIni, parseTanggal, toTanggalApi } from "@/lib/format";
import type { PembelianRingkas } from "@/types/contract";
import { usePembelianList } from "./hooks";
import { PembelianRow } from "./pembelian-row";

type Bulan = { key: string; label: string; items: PembelianRingkas[]; kg: number; rp: number };
type PeriodePembelian = Periode | "semua" | "custom";
const OPSI_PERIODE: { value: PeriodePembelian; label: string }[] = [
  ...periodeOptions,
  { value: "semua", label: "Semua" },
  { value: "custom", label: "Custom" },
];

function filterPeriode(list: PembelianRingkas[], periode: PeriodePembelian, dariCustom: string, sampaiCustom: string) {
  if (periode === "semua") return list;
  if (periode === "custom") {
    return list.filter(({ tanggal }) => tanggal >= dariCustom && tanggal <= sampaiCustom);
  }
  const { mulai, akhir } = rentangPeriode(periode);
  const dari = toTanggalApi(mulai);
  const sampai = toTanggalApi(akhir);
  return list.filter(({ tanggal }) => tanggal >= dari && tanggal <= sampai);
}

function kelompokBulan(list: PembelianRingkas[]): Bulan[] {
  const map = new Map<string, Bulan>();
  for (const p of list) {
    const key = p.tanggal.slice(0, 7);
    let b = map.get(key);
    if (!b) {
      b = { key, label: format(parseTanggal(p.tanggal), "MMMM yyyy", { locale: localeId }), items: [], kg: 0, rp: 0 };
      map.set(key, b);
    }
    b.items.push(p);
    b.kg += p.total_berat_gabah;
    b.rp += p.total_pembelian;
  }
  return [...map.values()];
}

export function PembelianListView() {
  const q = usePembelianList();
  const [periode, setPeriode] = useState<PeriodePembelian>("semua");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [ukuranHalaman, setUkuranHalaman] = useState(10);
  const [halamanDipilih, setHalaman] = useState(1);
  const awalDaftar = useRef<HTMLDivElement>(null);
  const hariIniApi = hariIni();
  const custom = periode === "custom";
  const rentangBelumLengkap = custom && (!dari || !sampai);
  const rentangTerbalik = custom && !!sampai && dari > sampai;
  const tanggalMendatang = custom && (dari > hariIniApi || sampai > hariIniApi);
  const siap = !rentangBelumLengkap && !rentangTerbalik && !tanggalMendatang;
  const nota = siap ? filterPeriode(q.data ?? [], periode, dari, sampai) : [];
  const jumlahHalaman = Math.max(1, Math.ceil(nota.length / ukuranHalaman));
  const halaman = Math.min(halamanDipilih, jumlahHalaman);
  const mulai = (halaman - 1) * ukuranHalaman;
  const akhir = mulai + ukuranHalaman;
  const bulan = kelompokBulan(nota);

  // Ringkasan bulan mencakup seluruh nota dalam periode yang dipilih.
  const bulanTampil: (Bulan & { jumlahNotaBulan: number })[] = [];
  let posisi = 0;
  for (const b of bulan) {
    const items = b.items.slice(Math.max(0, mulai - posisi), Math.max(0, akhir - posisi));
    posisi += b.items.length;
    if (items.length) bulanTampil.push({ ...b, items, jumlahNotaBulan: b.items.length });
    if (posisi >= akhir) break;
  }

  function gantiPeriode(pilihan: PeriodePembelian) {
    if (pilihan === periode) return;
    setPeriode(pilihan);
    setHalaman(1);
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
        title="Pembelian Gabah"
        description={q.data ? `${q.data.length} nota tercatat` : undefined}
        actions={
          <span className="hidden lg:block">
            <Link href="/pembelian/baru" className={buttonClasses({ size: "sm" })}>
              <Plus className="size-4" aria-hidden /> Catat Pembelian
            </Link>
          </span>
        }
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:px-8 lg:pb-10">
        <div className="mb-4 flex flex-col gap-3">
          <div className="rounded-card bg-brand">
            <Segmented
              label="Periode pembelian"
              tone="onBrand"
              value={periode}
              onChange={gantiPeriode}
              options={OPSI_PERIODE}
              className="[grid-template-columns:repeat(3,minmax(0,1fr))]! sm:[grid-template-columns:repeat(6,minmax(0,1fr))]! [&_button]:whitespace-normal!"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            {custom && (
              <div className="grid min-w-0 gap-3 min-[360px]:grid-cols-2 sm:max-w-lg sm:flex-1">
                <Field label="Dari tanggal" className="min-w-0" error={dari > hariIniApi ? "Tanggal tidak boleh di masa depan." : undefined}>
                  {({ id, describedBy, invalid }) => (
                    <Input id={id} type="date" className="min-w-0" max={hariIniApi} value={dari} aria-describedby={describedBy} aria-invalid={invalid}
                      onChange={(e) => { setDari(e.target.value); setHalaman(1); }}
                    />
                  )}
                </Field>
                <Field label="Sampai tanggal" className="min-w-0" error={sampai > hariIniApi ? "Tanggal tidak boleh di masa depan." : rentangTerbalik ? "Pilih tanggal yang sama atau setelah tanggal mulai." : undefined}>
                  {({ id, describedBy, invalid }) => (
                    <Input id={id} type="date" className="min-w-0" min={dari || undefined} max={hariIniApi} value={sampai} aria-describedby={describedBy} aria-invalid={invalid}
                      onChange={(e) => { setSampai(e.target.value); setHalaman(1); }}
                    />
                  )}
                </Field>
              </div>
            )}
            <UkuranHalaman value={ukuranHalaman} onChange={(ukuran) => {
              setUkuranHalaman(ukuran);
              setHalaman(1);
            }} />
          </div>
        </div>
        {q.isPending ? (
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex justify-between border-b border-line px-4 py-4 last:border-0">
                <Skeleton className="h-10 w-40" />
                <Skeleton className="h-10 w-24" />
              </div>
            ))}
          </div>
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : !siap ? (
          rentangBelumLengkap && <p className="text-sm text-ink-2">Isi tanggal awal dan akhir untuk melihat nota.</p>
        ) : bulan.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState
              icon={<Wheat className="size-6" aria-hidden />}
              text={periode === "semua" ? "Belum ada pembelian gabah yang dicatat." : "Tidak ada pembelian pada periode ini."}
              action={
                periode === "semua" ? (
                  <Link href="/pembelian/baru" className={buttonClasses()}>
                    <Plus className="size-5" aria-hidden /> Catat pembelian pertama
                  </Link>
                ) : (
                  <Button variant="secondary" onClick={() => gantiPeriode("semua")}>Lihat semua</Button>
                )
              }
            />
          </div>
        ) : (
          <div ref={awalDaftar} tabIndex={-1} className="flex scroll-mt-20 flex-col gap-6">
            {bulanTampil.map((b) => (
              <section key={b.key} aria-labelledby={`b-${b.key}`}>
                <div className="sticky top-16 z-10 -mx-4 flex flex-wrap items-baseline justify-between gap-x-3 bg-bg/95 px-4 py-2 backdrop-blur-sm lg:mx-0 lg:px-0">
                  <h2 id={`b-${b.key}`} className="text-base font-bold text-ink capitalize">
                    {b.label}
                  </h2>
                  <p className="num text-sm text-ink-2">
                    {b.jumlahNotaBulan} nota · {formatKg(b.kg)} · {formatRupiah(b.rp)}
                  </p>
                </div>
                <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {b.items.map((p) => (
                    <PembelianRow key={p.id} p={p} />
                  ))}
                </ul>
              </section>
            ))}
            {jumlahHalaman > 1 && (
              <NavigasiHalaman label="Halaman daftar pembelian gabah" halaman={halaman} jumlahHalaman={jumlahHalaman} pindah={pindahHalaman} />
            )}
          </div>
        )}
      </div>
      <StickyAction>
        <Link href="/pembelian/baru" className={buttonClasses({ block: true })}>
          <Plus className="size-5" aria-hidden /> Catat Pembelian Gabah
        </Link>
      </StickyAction>
    </>
  );
}
