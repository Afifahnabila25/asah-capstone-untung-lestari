"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Package } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Alert, EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { pesanError, readFieldIssues } from "@/lib/api/errors";
import { cn } from "@/lib/cn";
import { formatAngka, formatKg, formatTanggal, formatTanggalPanjang, hariIni, parseAngka, rapikanAngka } from "@/lib/format";
import { useLotList } from "@/features/lot/hooks";
import { kodeLot } from "@/features/lot/status";
import { usePengepulList, usePengepulNama } from "@/features/master/hooks";
import type { KloterDetail, KloterLot } from "@/types/contract";
import { useCreateKloter, useKloterDetails, useKloterList, useUbahKloter } from "./hooks";
import { JENIS, berlangsung, kodeKloter, type Jenis } from "./jenis";

/** Satu lot yang bisa dipilih. `maks` = batas berat yang boleh dimasukkan; `awalBerat` = isian awal saat mengubah. */
type Pilihan = { key: string; lotId: number; maks: number; pengepulId: number; tanggal: string; awalBerat?: number };
type Kelompok = { key: string; judul?: string; sub?: string; items: Pilihan[] };
type Isian = { on: boolean; berat: string };

type Sumber = { isPending: boolean; isError: boolean; refetch: () => void; kelompok: Kelompok[]; awal: string[] };

/** Form membuat kloter; dengan `ubah` menjadi form ubah kloter itu (PUT, kontrak §31). */
export function KloterForm({ jenis, ubah }: { jenis: Jenis; ubah?: KloterDetail }) {
  return jenis === "pengeringan" ? <FormPengeringan ubah={ubah} /> : <FormPenggilingan ubah={ubah} />;
}
function FormPengeringan({ ubah }: { ubah?: KloterDetail }) {
  return <Kerangka jenis="pengeringan" sumber={useSumberPengeringan(ubah)} ubah={ubah} />;
}
function FormPenggilingan({ ubah }: { ubah?: KloterDetail }) {
  return <Kerangka jenis="penggilingan" sumber={useSumberPenggilingan(ubah)} ubah={ubah} />;
}

function Kerangka({ jenis, sumber, ubah }: { jenis: Jenis; sumber: Sumber; ubah?: KloterDetail }) {
  return (
    <>
      <PageHeader
        title={ubah ? `Ubah Kloter ${kodeKloter(jenis, ubah.id)}` : JENIS[jenis].mulai}
        backHref={ubah ? `/produksi/${jenis}/${ubah.id}` : `/produksi${jenis === "penggilingan" ? "?tahap=penggilingan" : ""}`}
        backLabel={ubah ? "Batal, kembali ke detail kloter" : "Batal, kembali ke daftar kloter"}
        narrow
      />
      {sumber.isPending ? (
        <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-5 lg:px-8">
          <Skeleton className="h-20 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      ) : sumber.isError ? (
        <div className="mx-auto max-w-2xl px-4 pt-5 lg:px-8">
          <div className="rounded-card border border-line bg-surface">
            <ErrorState title="Daftar gabah belum bisa dimuat" onRetry={sumber.refetch} />
          </div>
        </div>
      ) : sumber.kelompok.length === 0 ? (
        <div className="mx-auto max-w-2xl px-4 pt-5 lg:px-8">
          <div className="rounded-card border border-line bg-surface">
            {jenis === "pengeringan" ? (
              <EmptyState
                icon={<Package className="size-6" aria-hidden />}
                title="Tidak ada gabah yang menunggu dikeringkan."
                text="Semua lot sudah masuk pengeringan. Lot baru terbentuk saat pembelian gabah dicatat."
                action={
                  <Link href="/pembelian/baru" className={buttonClasses()}>
                    Catat Pembelian Gabah
                  </Link>
                }
              />
            ) : (
              <EmptyState
                icon={<Package className="size-6" aria-hidden />}
                title="Belum ada gabah kering untuk digiling."
                text="Gabah harus masuk kloter pengeringan dulu sebelum bisa digiling."
                action={
                  <Link href="/produksi/pengeringan/baru" className={buttonClasses()}>
                    Mulai Pengeringan
                  </Link>
                }
              />
            )}
          </div>
        </div>
      ) : (
        <IsiForm jenis={jenis} kelompok={sumber.kelompok} awal={sumber.awal} ubah={ubah} />
      )}
    </>
  );
}

/** Pengeringan: lot yang masih punya berat belum diproses, yang paling lama masuk di atas. */
function useSumberPengeringan(ubah?: KloterDetail): Sumber {
  const lot = useLotList();
  const pengepul = usePengepulList();
  const pilih = useSearchParams().get("lot");
  // Saat mengubah, berat yang sudah dipakai kloter ini dianggap tersedia lagi.
  const dipakai = new Map((ubah?.lots ?? []).map((x) => [x.lot_id, x.berat_digunakan]));
  const items: Pilihan[] = (lot.data ?? [])
    .filter((l) => l.berat_tersedia > 0 || dipakai.has(l.id))
    .sort((a, b) => (a.tanggal_masuk === b.tanggal_masuk ? a.id - b.id : a.tanggal_masuk.localeCompare(b.tanggal_masuk)))
    .map((l) => ({
      key: String(l.id),
      lotId: l.id,
      maks: l.berat_tersedia + (dipakai.get(l.id) ?? 0),
      pengepulId: l.pengepul_id,
      tanggal: l.tanggal_masuk,
      awalBerat: dipakai.get(l.id),
    }));
  return {
    isPending: lot.isPending || pengepul.isPending,
    isError: lot.isError,
    refetch: () => lot.refetch(),
    kelompok: items.length ? [{ key: "lot", items }] : [],
    awal: ubah ? [...dipakai.keys()].map(String) : pilih ? [pilih] : [],
  };
}

/**
 * Penggilingan: lot dari kloter pengeringan yang masih berjalan, dikelompokkan per kloter.
 * Berat awal = berat saat dikeringkan; pekerja menurunkannya bila sudah ditimbang ulang.
 */
function useSumberPenggilingan(ubah?: KloterDetail): Sumber {
  const kering = useKloterList("pengeringan");
  const ids = (kering.data ?? []).filter((k) => berlangsung(k.status)).map((k) => k.id);
  const detail = useKloterDetails("pengeringan", ids);
  const lot = useLotList();
  const pengepul = usePengepulList();
  const dari = useSearchParams().get("dari");
  const kelompok: Kelompok[] = detail.data
    .slice()
    .sort((a, b) => a.tanggal_mulai.localeCompare(b.tanggal_mulai) || a.id - b.id)
    .map((k) => ({
      key: `kr${k.id}`,
      judul: kodeKloter("pengeringan", k.id),
      sub: `Dikeringkan sejak ${formatTanggal(k.tanggal_mulai)}`,
      items: k.lots.map((x) => {
        const l = lot.data?.find((y) => y.id === x.lot_id);
        return {
          key: `kr${k.id}:${x.lot_id}`,
          lotId: x.lot_id,
          maks: x.berat_digunakan,
          pengepulId: l?.pengepul_id ?? 0,
          tanggal: l?.tanggal_masuk ?? k.tanggal_mulai,
        };
      }),
    }));
  // Saat mengubah: lot kloter ini tampil di kelompok sendiri dan bisa dikurangi atau dilepas.
  // Untuk menambah berat, centang gabah dari kloter kering lain; BE yang memeriksa ketersediaannya.
  if (ubah) {
    kelompok.unshift({
      key: "ini",
      judul: `Sudah di ${kodeKloter("penggilingan", ubah.id)}`,
      sub: "Kurangi berat atau hapus centang untuk melepas lot",
      items: (ubah.lots ?? []).map((x) => {
        const l = lot.data?.find((y) => y.id === x.lot_id);
        return {
          key: `ini:${x.lot_id}`,
          lotId: x.lot_id,
          maks: x.berat_digunakan,
          pengepulId: l?.pengepul_id ?? 0,
          tanggal: l?.tanggal_masuk ?? ubah.tanggal_mulai,
          awalBerat: x.berat_digunakan,
        };
      }),
    });
  }
  const awal = ubah
    ? (ubah.lots ?? []).map((x) => `ini:${x.lot_id}`)
    : dari
      ? kelompok.filter((g) => g.key === `kr${dari}`).flatMap((g) => g.items.map((i) => i.key))
      : [];
  return {
    isPending: kering.isPending || (ids.length > 0 && detail.isPending) || lot.isPending || pengepul.isPending,
    isError: kering.isError || detail.isError || lot.isError,
    refetch: () => {
      kering.refetch();
      detail.refetch();
      lot.refetch();
    },
    kelompok,
    awal,
  };
}

function IsiForm({ jenis, kelompok, awal, ubah }: { jenis: Jenis; kelompok: Kelompok[]; awal: string[]; ubah?: KloterDetail }) {
  const router = useRouter();
  const toast = useToast();
  const create = useCreateKloter(jenis);
  const perbarui = useUbahKloter(jenis, ubah?.id ?? 0);
  const simpan = ubah ? perbarui : create;
  const nama = usePengepulNama();
  const semuaItem = useMemo(() => kelompok.flatMap((g) => g.items), [kelompok]);
  const satuKelompok = kelompok.length === 1 && !kelompok[0].judul;

  const [tanggal, setTanggal] = useState(ubah?.tanggal_mulai ?? hariIni());
  const [catatan, setCatatan] = useState(ubah?.catatan ?? "");
  const [isian, setIsian] = useState<Record<string, Isian>>(() => {
    // Satu-satunya pilihan langsung tercentang: tidak perlu ketukan tambahan.
    const on = new Set(semuaItem.length === 1 ? [semuaItem[0].key] : awal);
    return Object.fromEntries(semuaItem.map((i) => [i.key, { on: on.has(i.key), berat: formatAngka(i.awalBerat ?? i.maks) }]));
  });
  const [coba, setCoba] = useState(false);
  const [errServer, setErrServer] = useState<Record<string, string>>({});
  const [errTanggal, setErrTanggal] = useState<string | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);
  const urutanKirim = useRef<string[]>([]);

  // Daftar lot bisa berubah saat form terbuka (data dimuat ulang), jadi lot baru belum punya isian.
  const isianDari = (i: Pilihan): Isian => isian[i.key] ?? { on: false, berat: formatAngka(i.maks) };

  const dipilih = semuaItem.filter((i) => isianDari(i).on);
  function errBerat(i: Pilihan): string | null {
    const s = isianDari(i).berat;
    if (!s.trim()) return "Isi berat";
    const n = parseAngka(s);
    if (!Number.isFinite(n)) return "Isi dengan angka, contoh 1.000";
    if (n <= 0) return "Berat harus lebih dari 0";
    if (n > i.maks) return `Paling banyak ${formatKg(i.maks)}`;
    return null;
  }
  const tanggalSalah = !tanggal ? "Tanggal wajib diisi" : tanggal > hariIni() ? "Tanggal tidak boleh setelah hari ini" : null;

  function ubahIsian(i: Pilihan, patch: Partial<Isian>) {
    const key = i.key;
    setIsian((s) => ({ ...s, [key]: { ...(s[key] ?? isianDari(i)), ...patch } }));
    setErrServer((e) => {
      if (!e[key]) return e;
      const rest = { ...e };
      delete rest[key];
      return rest;
    });
  }

  function kirim(e: FormEvent) {
    e.preventDefault();
    setCoba(true);
    setGagal(null);
    if (tanggalSalah || dipilih.length === 0 || dipilih.some((i) => errBerat(i))) {
      setGagal(dipilih.length === 0 ? "Pilih minimal satu lot." : "Ada isian yang perlu diperbaiki. Lihat tanda merah di bawah.");
      return;
    }
    // Lot yang sama dari dua kloter kering digabung jadi satu baris permintaan.
    const perLot = new Map<number, { berat: number; keys: string[] }>();
    for (const i of dipilih) {
      const cur = perLot.get(i.lotId) ?? { berat: 0, keys: [] };
      cur.berat += parseAngka(isianDari(i).berat);
      cur.keys.push(i.key);
      perLot.set(i.lotId, cur);
    }
    const lots: KloterLot[] = [...perLot].map(([lot_id, v]) => ({ lot_id, berat_digunakan: v.berat }));
    urutanKirim.current = [...perLot.values()].map((v) => v.keys[0]);

    simpan.mutate(
      { tanggal_mulai: tanggal, lots, catatan: catatan.trim() },
      {
        onSuccess: (data) => {
          if (ubah) {
            toast("success", `Kloter ${kodeKloter(jenis, ubah.id)} diperbarui.`);
            router.replace(`/produksi/${jenis}/${ubah.id}`);
          } else router.replace(`/produksi/${jenis}/${data.id}?baru=1`);
        },
        onError: (err) => {
          if (err instanceof ApiError && err.status === 401) return;
          const issues = err instanceof ApiError && err.status === 422 ? readFieldIssues(err.details) : [];
          const perBaris: Record<string, string> = {};
          let lain: string | null = null;
          for (const it of issues) {
            const m = /^lots\.(\d+)\./.exec(it.field);
            const key = m ? urutanKirim.current[Number(m[1])] : undefined;
            if (key) perBaris[key] = it.message;
            else if (it.field === "tanggal_mulai") setErrTanggal(it.message);
            else lain = it.message;
          }
          setErrServer(perBaris);
          setGagal(issues.length ? (lain ?? "Ada isian yang perlu diperbaiki. Lihat tanda merah di bawah.") : pesanError(err));
          if (!issues.length) toast("error", "Kloter belum tersimpan");
        },
      },
    );
  }

  const totalKg = dipilih.reduce((s, i) => {
    const n = parseAngka(isianDari(i).berat);
    return s + (Number.isFinite(n) && n > 0 ? n : 0);
  }, 0);
  const jumlahLot = new Set(dipilih.map((i) => i.lotId)).size;

  return (
    <form onSubmit={kirim} noValidate className="flex min-h-[calc(100dvh-4rem)] flex-col lg:min-h-0">
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-8 lg:px-8">
        {gagal && (
          <div className="mb-5">
            <Alert title={ubah ? "Perubahan belum tersimpan" : "Kloter belum tersimpan"}>{gagal}</Alert>
          </div>
        )}

        <Field
          label="Tanggal mulai"
          error={(coba ? tanggalSalah : null) ?? errTanggal ?? undefined}
          hint={/^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? formatTanggalPanjang(tanggal) : undefined}
        >
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              type="date"
              max={hariIni()}
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setErrTanggal(null);
              }}
              aria-describedby={describedBy}
              aria-invalid={invalid}
            />
          )}
        </Field>

        <fieldset className="mt-6">
          <legend className="text-base font-bold text-ink">
            {jenis === "pengeringan" ? "Lot yang dikeringkan" : "Gabah kering yang digiling"}
          </legend>
          <p className="mt-0.5 text-sm text-ink-2">
            {jenis === "pengeringan"
              ? "Centang lot, lalu sesuaikan beratnya bila hanya sebagian yang masuk oven."
              : "Berat terisi sesuai saat dikeringkan. Ubah bila gabah sudah ditimbang ulang."}
          </p>

          <div className="mt-3 flex flex-col gap-4">
            {kelompok.map((g) => {
              const semuaOn = g.items.every((i) => isianDari(i).on);
              return (
                <div key={g.key} className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
                  {!satuKelompok && g.judul && (
                    <label className="flex min-h-14 cursor-pointer items-center gap-3 border-b border-line bg-bg/60 px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={semuaOn}
                        onChange={(e) => g.items.forEach((i) => ubahIsian(i, { on: e.target.checked }))}
                        className="size-6 shrink-0 accent-brand"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="num block font-bold text-ink">{g.judul}</span>
                        {g.sub && <span className="block text-sm text-ink-2">{g.sub}</span>}
                      </span>
                      <span className="num shrink-0 text-sm font-semibold text-ink-2">
                        {formatKg(g.items.reduce((s, i) => s + i.maks, 0))}
                      </span>
                    </label>
                  )}
                  <ul className="divide-y divide-line">
                    {g.items.map((i) => (
                      <BarisLot
                        key={i.key}
                        jenis={jenis}
                        p={i}
                        nama={nama(i.pengepulId)}
                        isian={isianDari(i)}
                        error={errServer[i.key] ?? (coba && isianDari(i).on ? errBerat(i) : null)}
                        onUbah={(patch) => ubahIsian(i, patch)}
                      />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          {coba && dipilih.length === 0 && (
            <p className="mt-3 flex items-start gap-1.5 text-sm text-danger" role="alert">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              Pilih minimal satu lot.
            </p>
          )}
        </fieldset>

        <Field label="Catatan" optional className="mt-6">
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              rows={3}
              value={catatan}
              maxLength={500}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder={jenis === "pengeringan" ? "Contoh: oven 1, gabah agak basah" : "Contoh: mesin 2, operator Pak Slamet"}
              aria-describedby={describedBy}
            />
          )}
        </Field>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-line bg-surface/97 pb-[env(safe-area-inset-bottom)] shadow-sheet backdrop-blur-sm lg:static lg:mx-auto lg:w-full lg:max-w-2xl lg:border-0 lg:bg-transparent lg:px-8 lg:pb-8 lg:shadow-none lg:backdrop-blur-none">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-5 lg:py-4 lg:shadow-card">
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="text-sm text-ink-2">{jenis === "pengeringan" ? "Total dikeringkan" : "Total digiling"}</p>
            <p className="num truncate text-lg font-bold text-ink">{formatKg(totalKg)}</p>
            <p className="num truncate text-sm text-ink-2">{jumlahLot ? `dari ${jumlahLot} lot` : "Belum ada lot dipilih"}</p>
          </div>
          <Button type="submit" loading={simpan.isPending} className="min-w-32">
            {simpan.isPending ? "Menyimpan…" : ubah ? "Simpan perubahan" : "Simpan"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function BarisLot({
  jenis,
  p,
  nama,
  isian,
  error,
  onUbah,
}: {
  jenis: Jenis;
  p: Pilihan;
  nama: string;
  isian: Isian;
  error: string | null;
  onUbah: (patch: Partial<Isian>) => void;
}) {
  const id = `berat-${p.key}`;
  return (
    <li className={cn(isian.on && "bg-brand-tint/40")}>
      <label className="flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3">
        <input
          type="checkbox"
          checked={isian.on}
          onChange={(e) => onUbah({ on: e.target.checked })}
          className="size-6 shrink-0 accent-brand"
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="num rounded-[6px] bg-bg px-2 py-0.5 text-sm font-bold text-ink">{kodeLot(p.lotId)}</span>
            <span className="truncate font-semibold text-ink">{nama}</span>
          </span>
          <span className="num mt-0.5 block text-sm text-ink-2">Masuk {formatTanggal(p.tanggal)}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="num block font-bold text-ink">{formatKg(p.maks)}</span>
          <span className="block text-sm text-ink-2">
            {p.awalBerat !== undefined ? "paling banyak" : jenis === "pengeringan" ? "belum diproses" : "saat dikeringkan"}
          </span>
        </span>
      </label>
      {isian.on && (
        <div className="flex flex-col gap-1.5 px-4 pb-4 pl-13">
          <label htmlFor={id} className="text-sm font-semibold text-ink">
            {jenis === "pengeringan" ? "Berat dikeringkan" : "Berat gabah kering"}
          </label>
          <Input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            suffix="kg"
            value={isian.berat}
            onChange={(e) => onUbah({ berat: e.target.value })}
            onBlur={(e) => onUbah({ berat: rapikanAngka(e.target.value) })}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-err` : undefined}
          />
          {error && (
            <p id={`${id}-err`} className="flex items-start gap-1.5 text-sm text-danger" role="alert">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
