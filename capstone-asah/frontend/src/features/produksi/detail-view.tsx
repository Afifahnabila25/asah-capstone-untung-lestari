"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckCircle2, ChevronRight, Factory, Pencil, Plus } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { Alert, ErrorState, Skeleton } from "@/components/ui/states";
import { TombolHapus } from "@/components/ui/tombol-hapus";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { pesanError, readFieldIssues } from "@/lib/api/errors";
import { formatAngka, formatKg, formatTanggal, formatTanggalPanjang, hariIni, parseAngka, rapikanAngka } from "@/lib/format";
import { useLotList } from "@/features/lot/hooks";
import { kodeLot } from "@/features/lot/status";
import { usePengepulList, usePengepulNama } from "@/features/master/hooks";
import type { HasilProduksi, KloterDetail } from "@/types/contract";
import { useCreateHasil, useHapusHasil, useHapusKloter, useHasilList, useKloter, useUbahHasil } from "./hooks";
import { JENIS, berlangsung, jumlahLot, kodeKloter, labelStatus, rendemen, type Jenis } from "./jenis";

const persen = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

export function KloterDetailView({ jenis, id }: { jenis: Jenis; id: string }) {
  const q = useKloter(jenis, id);
  const lot = useLotList();
  const pengepul = usePengepulList();
  const baru = useSearchParams().get("baru") === "1";
  const k = q.data;
  const notFound = q.error instanceof ApiError && q.error.status === 404;
  const judul = `Kloter ${/^\d+$/.test(id) ? kodeKloter(jenis, Number(id)) : id}`;
  const kembali = `/produksi${jenis === "penggilingan" ? "?tahap=penggilingan" : ""}`;

  return (
    <>
      <PageHeader
        title={judul}
        description={k ? `${JENIS[jenis].label} · mulai ${formatTanggal(k.tanggal_mulai)}` : undefined}
        backHref={kembali}
        narrow
      />
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-10 lg:px-8">
        {q.isPending ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-40 rounded-card" />
            <Skeleton className="h-56 rounded-card" />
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
                <Link href={kembali} className={buttonClasses({ variant: "secondary" })}>
                  Lihat semua kloter
                </Link>
              </div>
            )}
          </div>
        ) : k ? (
          <>
            {baru && berlangsung(k.status) && (
              <div role="status" className="mb-5 flex gap-3 rounded-card border border-brand/25 bg-brand-tint p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold text-ink">Kloter tersimpan</p>
                  <p className="text-sm text-ink">
                    {jenis === "pengeringan"
                      ? `${jumlahLot(k)} lot masuk pengeringan. Setelah kering, lanjutkan ke penggilingan.`
                      : "Catat hasil Padi PK di bawah setelah penggilingan selesai."}
                  </p>
                </div>
              </div>
            )}

            <Ringkas jenis={jenis} k={k} />

            {jenis === "penggilingan" ? (
              <BagianHasil k={k} />
            ) : berlangsung(k.status) ? (
              <Link
                href={`/produksi/penggilingan/baru?dari=${k.id}`}
                className={buttonClasses({ block: true }) + " mt-5"}
              >
                <Factory className="size-5" aria-hidden /> Giling kloter ini
              </Link>
            ) : null}

            <h2 className="mt-7 mb-2 text-lg font-bold text-ink">Lot dalam kloter ini</h2>
            {lot.isPending || pengepul.isPending ? (
              <Skeleton className="h-40 rounded-card" />
            ) : (
              <DaftarLot k={k} />
            )}

            <AksiKloter jenis={jenis} k={k} kembali={kembali} />
          </>
        ) : null}
      </div>
    </>
  );
}

function Ringkas({ jenis, k }: { jenis: Jenis; k: KloterDetail }) {
  const jalan = berlangsung(k.status);
  return (
    <section aria-label="Ringkasan kloter" className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-ink-2">{jenis === "pengeringan" ? "Gabah dikeringkan" : "Gabah digiling"}</p>
          <p className="num mt-0.5 text-3xl font-bold tracking-tight text-ink">{formatKg(k.total_berat_gabah)}</p>
          <p className="num mt-0.5 text-sm text-ink-2">dari {jumlahLot(k)} lot</p>
        </div>
        <Badge tone={jalan ? "brand" : "neutral"}>
          {!jalan && <CheckCircle2 className="size-4" aria-hidden />}
          {labelStatus(jenis, k.status)}
        </Badge>
      </div>
      {k.catatan ? <p className="mt-4 border-t border-line pt-3 text-base text-ink">{k.catatan}</p> : null}
    </section>
  );
}

function DaftarLot({ k }: { k: KloterDetail }) {
  const lot = useLotList();
  const nama = usePengepulNama();
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {(k.lots ?? []).map((x) => {
        const l = lot.data?.find((y) => y.id === x.lot_id);
        return (
          <li key={x.lot_id}>
            <Link href={`/lot/${x.lot_id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-bg">
              <span className="num shrink-0 rounded-[6px] bg-bg px-2 py-1 text-sm font-bold text-ink">{kodeLot(x.lot_id)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-ink">{l ? nama(l.pengepul_id) : "Lot tidak ditemukan"}</span>
                {l && <span className="num block text-sm whitespace-nowrap text-ink-2">Masuk {formatTanggal(l.tanggal_masuk)}</span>}
              </span>
              <span className="num shrink-0 font-bold text-ink">{formatKg(x.berat_digunakan)}</span>
              <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function AksiKloter({ jenis, k, kembali }: { jenis: Jenis; k: KloterDetail; kembali: string }) {
  const router = useRouter();
  const toast = useToast();
  const hapus = useHapusKloter(jenis, k.id);
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 border-t border-line pt-5">
      <Link href={`/produksi/${jenis}/${k.id}/ubah`} className={buttonClasses({ variant: "secondary" })}>
        <Pencil className="size-5" aria-hidden /> Ubah
      </Link>
      <TombolHapus
        judul={`Hapus kloter ${kodeKloter(jenis, k.id)}?`}
        dampak={
          <>
            <p>
              {formatKg(k.total_berat_gabah)} gabah dari {jumlahLot(k)} lot dikembalikan ke lot asalnya.
            </p>
            <p className="mt-2 text-sm text-ink-2">
              {jenis === "pengeringan"
                ? "Kalau gabahnya sudah masuk penggilingan, penghapusan akan ditolak."
                : "Kalau kloter ini sudah punya catatan hasil Padi PK, hapus hasilnya dulu."}
            </p>
          </>
        }
        jalankan={() => hapus.mutateAsync()}
        onSelesai={() => {
          toast("success", `Kloter ${kodeKloter(jenis, k.id)} dihapus.`);
          router.replace(kembali);
        }}
      />
    </div>
  );
}

/** Hasil PK dicatat per kloter penggilingan (kontrak §17); satu kloter bisa punya beberapa catatan. */
function BagianHasil({ k }: { k: KloterDetail }) {
  const hasil = useHasilList();
  const [tambah, setTambah] = useState(false);
  const daftar = (hasil.data ?? [])
    .filter((x) => x.kloter_penggilingan_id === k.id)
    .sort((a, b) => a.tanggal_produksi.localeCompare(b.tanggal_produksi) || a.id - b.id);
  const total = daftar.reduce((s, h) => s + h.berat_pk, 0);
  return (
    <section aria-labelledby="hasil" className="mt-7">
      <h2 id="hasil" className="mb-2 text-lg font-bold text-ink">
        Hasil Padi PK
      </h2>
      {hasil.isPending ? (
        <Skeleton className="h-40 rounded-card" />
      ) : hasil.isError ? (
        <div className="rounded-card border border-line bg-surface">
          <ErrorState title="Hasil belum bisa dimuat" onRetry={() => hasil.refetch()} className="py-6" />
        </div>
      ) : daftar.length ? (
        <>
          <RingkasHasil total={total} gabah={k.total_berat_gabah} />
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {daftar.map((h) => (
              <BarisHasil key={h.id} h={h} k={k} />
            ))}
          </ul>
          {berlangsung(k.status) &&
            (tambah ? (
              <div className="mt-3">
                <FormHasil k={k} onSelesai={() => setTambah(false)} />
              </div>
            ) : (
              <Button variant="secondary" block className="mt-3" icon={<Plus className="size-5" aria-hidden />} onClick={() => setTambah(true)}>
                Tambah catatan hasil
              </Button>
            ))}
        </>
      ) : berlangsung(k.status) ? (
        <FormHasil k={k} />
      ) : (
        <p className="rounded-card border border-line bg-surface p-4 text-ink-2">Kloter ini tidak punya catatan hasil.</p>
      )}
    </section>
  );
}

function RingkasHasil({ total, gabah }: { total: number; gabah: number }) {
  const r = rendemen(total, gabah);
  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-ink-2">Padi PK dihasilkan</dt>
          <dd className="num mt-0.5 text-2xl font-bold tracking-tight text-ink">{formatKg(total)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-2">Perkiraan rendemen</dt>
          <dd className="num mt-0.5 text-2xl font-bold tracking-tight text-ink">
            {Number.isFinite(r) ? `${persen.format(r)}%` : "—"}
          </dd>
        </div>
      </dl>
      <p className="num mt-3 border-t border-line pt-3 text-sm text-ink-2">
        Perkiraan = Hasil Padi PK ÷ {formatKg(gabah)} gabah giling. Angka resmi menunggu perhitungan dari server.
      </p>
    </div>
  );
}

function BarisHasil({ h, k }: { h: HasilProduksi; k: KloterDetail }) {
  const toast = useToast();
  const hapus = useHapusHasil();
  const [ubah, setUbah] = useState(false);
  return (
    <li className="px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="num block text-base font-bold text-ink">{formatKg(h.berat_pk)}</span>
          <span className="num block truncate text-sm text-ink-2">
            {formatTanggalPanjang(h.tanggal_produksi)}
            {h.catatan ? ` · ${h.catatan}` : ""}
          </span>
        </span>
      </div>
      <div className="mt-2 flex gap-2">
        <Button variant="secondary" size="sm" icon={<Pencil className="size-4" aria-hidden />} onClick={() => setUbah(true)}>
          Ubah
        </Button>
        <TombolHapus
          size="sm"
          judul={`Hapus hasil ${formatKg(h.berat_pk)}?`}
          dampak={
            <>
              <p>Stok Padi PK berkurang {formatKg(h.berat_pk)}.</p>
              <p className="mt-2 text-sm text-ink-2">Kalau Padi PK-nya sudah terjual dan stok tidak cukup, penghapusan akan ditolak.</p>
            </>
          }
          jalankan={() => hapus.mutateAsync(h.id)}
          onSelesai={() => toast("success", `Hasil ${formatKg(h.berat_pk)} dihapus. Stok Padi PK disesuaikan.`)}
        />
      </div>
      <Sheet open={ubah} onClose={() => setUbah(false)} title="Ubah hasil Padi PK">
        {ubah && <FormHasil k={k} awal={h} onSelesai={() => setUbah(false)} polos />}
      </Sheet>
    </li>
  );
}

/** Form catat hasil; dengan `awal` menjadi form ubah (PUT, kontrak §31). `polos` = tanpa bingkai kartu (di dalam Sheet). */
function FormHasil({ k, awal, onSelesai, polos }: { k: KloterDetail; awal?: HasilProduksi; onSelesai?: () => void; polos?: boolean }) {
  const toast = useToast();
  const create = useCreateHasil();
  const ubah = useUbahHasil();
  const simpan = awal ? ubah : create;
  const [tanggal, setTanggal] = useState(awal?.tanggal_produksi ?? (hariIni() < k.tanggal_mulai ? k.tanggal_mulai : hariIni()));
  const [berat, setBerat] = useState(awal ? rapikanAngka(String(awal.berat_pk)) : "");
  const [catatan, setCatatan] = useState(awal?.catatan ?? "");
  const [coba, setCoba] = useState(false);
  const [errServer, setErrServer] = useState<{ tanggal?: string; berat?: string }>({});
  const [gagal, setGagal] = useState<string | null>(null);

  const n = parseAngka(berat);
  const errTanggal = !tanggal
    ? "Tanggal wajib diisi"
    : tanggal > hariIni()
      ? "Tanggal tidak boleh setelah hari ini"
      : tanggal < k.tanggal_mulai
        ? "Tanggal tidak boleh sebelum penggilingan dimulai"
        : null;
  const errBerat = !berat.trim()
    ? "Isi berat Padi PK"
    : !Number.isFinite(n)
      ? "Isi dengan angka, contoh 900"
      : n <= 0
        ? "Berat harus lebih dari 0"
        : n > k.total_berat_gabah
          ? `Tidak mungkin lebih dari gabah yang digiling (${formatKg(k.total_berat_gabah)})`
          : null;
  const r = Number.isFinite(n) && n > 0 ? rendemen(n, k.total_berat_gabah) : NaN;
  const aneh = Number.isFinite(r) && r <= 100 && (r < 45 || r > 75);

  function kirim(e: FormEvent) {
    e.preventDefault();
    setCoba(true);
    setGagal(null);
    if (errTanggal || errBerat) return;
    const body = { kloter_penggilingan_id: k.id, tanggal_produksi: tanggal, berat_pk: n, catatan: catatan.trim() };
    const opsi = {
        onError: (err: unknown) => {
          if (err instanceof ApiError && err.status === 401) return;
          const issues = err instanceof ApiError && err.status === 422 ? readFieldIssues(err.details) : [];
          setErrServer({
            tanggal: issues.find((i) => i.field === "tanggal_produksi")?.message,
            berat: issues.find((i) => i.field === "berat_pk")?.message,
          });
          setGagal(issues.length ? "Ada isian yang perlu diperbaiki." : pesanError(err));
        },
    };
    if (awal) {
      ubah.mutate(
        { id: awal.id, body },
        {
          ...opsi,
          onSuccess: () => {
            toast("success", "Hasil diperbarui. Stok Padi PK disesuaikan.");
            onSelesai?.();
          },
        },
      );
    } else {
      create.mutate(body, {
        ...opsi,
        onSuccess: (d) => {
          toast("success", `Hasil tersimpan. Stok Padi PK bertambah ${formatKg(d.stok_bertambah)}.`);
          onSelesai?.();
        },
      });
    }
  }

  return (
    <form onSubmit={kirim} noValidate className={polos ? "pb-2" : "rounded-card border border-line bg-surface p-4 shadow-card sm:p-5"}>
      {!awal && (
        <p className="mb-4 text-sm text-ink-2">
          Setelah ditimbang, catat beratnya di sini. Stok Padi PK bertambah otomatis.
        </p>
      )}
      {gagal && (
        <div className="mb-4">
          <Alert title={awal ? "Perubahan belum tersimpan" : "Hasil belum tersimpan"}>{gagal}</Alert>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Berat PK"
          error={errServer.berat ?? (coba ? errBerat : null) ?? undefined}
          hint={
            Number.isFinite(r) && r <= 100
              ? `Perkiraan rendemen ${persen.format(r)}% dari ${formatKg(k.total_berat_gabah)} gabah`
              : `Dari ${formatKg(k.total_berat_gabah)} gabah giling`
          }
        >
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              suffix="kg"
              value={berat}
              onChange={(e) => {
                setBerat(e.target.value);
                setErrServer((s) => ({ ...s, berat: undefined }));
              }}
              onBlur={(e) => setBerat(rapikanAngka(e.target.value))}
              aria-describedby={describedBy}
              aria-invalid={invalid}
            />
          )}
        </Field>
        <Field label="Tanggal hasil" error={errServer.tanggal ?? (coba ? errTanggal : null) ?? undefined}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              type="date"
              min={k.tanggal_mulai}
              max={hariIni()}
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setErrServer((s) => ({ ...s, tanggal: undefined }));
              }}
              aria-describedby={describedBy}
              aria-invalid={invalid}
            />
          )}
        </Field>
      </div>
      {aneh && !errBerat && (
        <div className="mt-4">
          <Alert tone="warn" title="Periksa lagi beratnya">
            Perkiraan rendemen {persen.format(r)}% jauh dari biasanya. Tetap bisa disimpan bila memang benar.
          </Alert>
        </div>
      )}
      <Field label="Catatan" optional className="mt-4">
        {({ id, describedBy }) => (
          <Textarea
            id={id}
            rows={2}
            maxLength={500}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Contoh: 18 karung @50 kg"
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Button type="submit" block loading={simpan.isPending} className="mt-5">
        {simpan.isPending
          ? "Menyimpan…"
          : awal
            ? "Simpan perubahan"
            : Number.isFinite(n) && n > 0
              ? `Simpan hasil ${formatAngka(n)} kg`
              : "Simpan hasil"}
      </Button>
    </form>
  );
}
