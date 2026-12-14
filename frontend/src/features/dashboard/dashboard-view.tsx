"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronRight, Factory, Package, Plus } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { StickyAction } from "@/components/layout/page-header";
import { useOpenCatat } from "@/components/layout/app-shell";
import { env } from "@/lib/env";
import { formatKg, formatRupiah, formatRupiahRingkas, formatTanggal } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useMe } from "@/features/auth/hooks";
import { PembelianRow } from "@/features/pembelian/pembelian-row";
import { usePembelianList } from "@/features/pembelian/hooks";
import { periodeOptions, rentangPeriode, useDashboard, type Periode } from "./hooks";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

function sapaan(d = new Date()) {
  const h = d.getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

function labelRentang(p: Periode) {
  const { mulai, akhir } = rentangPeriode(p);
  const f = (d: Date, pola: string) => format(d, pola, { locale: localeId });
  if (p === "hari") return f(akhir, "EEEE, d MMMM yyyy");
  return `${f(mulai, mulai.getMonth() === akhir.getMonth() ? "d" : "d MMM")} – ${f(akhir, "d MMMM yyyy")}`;
}

export function DashboardView() {
  const [periode, setPeriode] = useState<Periode>("bulan");
  const dash = useDashboard(periode);
  const me = useMe();
  const openCatat = useOpenCatat();
  const d = dash.data;

  return (
    <>
      <section className="bg-brand text-on-brand">
        <div className="mx-auto max-w-5xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-12 lg:px-8 lg:pt-8 lg:pb-14">
          <div className="flex items-start justify-between gap-3">
            {/* Di ponsel tidak ada sidebar, jadi logo tampil di pita; latar putih agar hijau logo tetap kontras di atas teal. */}
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white shadow-card lg:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG statis kecil */}
              <img src="/logo-ud-ul.svg" alt="" width={36} height={36} className="size-9" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-on-brand-2">
                {sapaan()}
                {me.data ? `, ${me.data.username}` : ""}
              </p>
              <h1 className="truncate text-2xl font-extrabold tracking-tight">UD Untung Lestari</h1>
            </div>
            <button
              type="button"
              onClick={openCatat}
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/12 px-4 font-semibold ring-1 ring-white/35 hover:bg-white/20 lg:hidden"
            >
              <Plus className="size-5" aria-hidden /> Catat
            </button>
          </div>
          <div className="mt-5 lg:max-w-lg">
            <Segmented label="Periode ringkasan" tone="onBrand" value={periode} onChange={setPeriode} options={periodeOptions} />
            <p className="mt-2 text-sm text-on-brand-2" aria-live="polite">
              Ringkasan {labelRentang(periode)}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-8 max-w-5xl px-4 lg:px-8">
        {dash.isError && !d ? (
          <div className="rounded-card bg-surface shadow-card">
            <ErrorState text="Ringkasan belum bisa dimuat. Pencatatan tetap bisa dilakukan." onRetry={() => dash.refetch()} />
          </div>
        ) : (
          <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", dash.isFetching && d && "opacity-70 transition-opacity")}>
            <Stat label="Stok beras" value={d && formatKg(d.stok_beras)} sub="per hari ini" lead />
            <Stat label="Gabah dibeli" value={d && formatKg(d.total_pembelian_gabah)} />
            <Stat label="Beras dihasilkan" value={d && formatKg(d.total_hasil_beras)} />
            <Stat
              label="Penjualan"
              value={d && formatRupiahRingkas(d.total_penjualan)}
              sub={d ? formatRupiah(d.total_penjualan) : undefined}
            />
          </div>
        )}

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 pb-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:pb-0">
          <section aria-labelledby="proses">
            <h2 id="proses" className="mb-2 text-lg font-bold text-ink">
              Sedang diproses
            </h2>
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              <ProsesRow
                href="/lot?status=aktif"
                icon={<Package className="size-5" aria-hidden />}
                value={d?.jumlah_lot_aktif}
                unit="lot gabah"
                text="belum selesai digiling"
              />
              <ProsesRow
                href="/produksi"
                icon={<Factory className="size-5" aria-hidden />}
                value={d?.jumlah_kloter_berlangsung}
                unit="kloter"
                text="sedang dikeringkan atau digiling"
              />
            </ul>
          </section>
          <PembelianTerbaru />
          {env.mocking && (
            <p className="-mt-2 text-sm text-ink-2 lg:hidden">Mode data contoh: angka di halaman ini bukan data usaha.</p>
          )}
        </div>
      </div>

      <StickyAction>
        <Link href="/pembelian/baru" className={buttonClasses({ block: true })}>
          <Plus className="size-5" aria-hidden /> Catat Pembelian Gabah
        </Link>
      </StickyAction>
    </>
  );
}

function Stat({ label, value, sub, lead }: { label: string; value?: string; sub?: string; lead?: boolean }) {
  return (
    <div className={cn("min-w-0 rounded-card border border-line bg-surface p-4 shadow-card", lead && "border-brand/25")}>
      <p className="truncate text-sm font-medium text-ink-2">{label}</p>
      {value ? (
        <p className="num mt-1.5 truncate text-[1.375rem] leading-8 font-bold tracking-tight text-ink lg:text-2xl">
          {value}
        </p>
      ) : (
        <Skeleton className="mt-2.5 h-6 w-24" />
      )}
      {sub && value && <p className="num mt-0.5 truncate text-sm text-ink-2">{sub}</p>}
    </div>
  );
}

function ProsesRow({ href, icon, value, unit, text }: { href: string; icon: ReactNode; value?: number; unit: string; text: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-bg">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-tint text-brand">{icon}</span>
        <span className="min-w-0 flex-1">
          {value === undefined ? (
            <Skeleton className="h-5 w-28" />
          ) : (
            <span className="block text-base font-semibold text-ink">
              <span className="num">{value}</span> {unit}
            </span>
          )}
          <span className="block text-sm text-ink-2">{text}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
      </Link>
    </li>
  );
}

function PembelianTerbaru() {
  const q = usePembelianList();
  const items = (q.data ?? []).slice(0, 4);
  return (
    <section aria-labelledby="terbaru">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 id="terbaru" className="text-lg font-bold text-ink">
          Pembelian terbaru
        </h2>
        <Link href="/pembelian" className="-my-2 py-2 text-base font-semibold text-brand hover:underline">
          Lihat semua
        </Link>
      </div>
      <div className="overflow-hidden rounded-card border border-line bg-surface">
        {q.isPending ? (
          <div className="divide-y divide-line">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex justify-between px-4 py-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-20" />
              </div>
            ))}
          </div>
        ) : q.isError ? (
          <ErrorState onRetry={() => q.refetch()} />
        ) : items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="font-semibold text-ink">Tidak ada data.</p>
            <p className="mt-1 text-sm text-ink-2">Pembelian gabah yang dicatat akan muncul di sini.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((p) => (
              <PembelianRow key={p.id} p={p} />
            ))}
          </ul>
        )}
      </div>
      {q.data && q.data.length > 0 && (
        <p className="mt-2 text-sm text-ink-2">Terakhir dicatat {formatTanggal(q.data[0].tanggal)}</p>
      )}
    </section>
  );
}
