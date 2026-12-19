"use client";
import { useState } from "react";
import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Lightbulb,
  Loader2,
  MessageSquareText,
  RotateCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Alert, Skeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { readFieldIssues } from "@/lib/api/errors";
import { cn } from "@/lib/cn";
import { formatRupiah, parseAngka, rapikanAngka } from "@/lib/format";
import type {
  AiPengepul,
  AiPeringkat,
  AiPeringkatBaris,
  AiPrediksi,
  AiUrut,
} from "@/types/contract";
import { BingkaiAi, formatRendemen, labelSumberHarga } from "./hasil-ai";
import {
  pesanAi,
  useAiHealth,
  useAiPengepul,
  useMenungguLama,
  usePenjelasan,
  usePeringkatPengepul,
  usePrediksiRendemen,
} from "./hooks";

/** Batas harga yang diterima layanan AI (Rp per kg, tidak termasuk batasnya). */
const HARGA_MIN = 3_000;
const HARGA_MAKS = 15_000;

function cekHarga(raw: string): string | undefined {
  const n = parseAngka(raw);
  if (!Number.isFinite(n)) return "Isi harga dengan angka, mis. 7.300";
  if (n <= HARGA_MIN || n >= HARGA_MAKS)
    return "Harga harus antara Rp3.000 dan Rp15.000 per kg";
}

/** Pesan 422 dari BE untuk satu field (mis. "harga_beli_kg" atau "penawaran.0.harga_beli_kg"). */
function pesanField(err: unknown, field: string): string | undefined {
  if (!(err instanceof ApiError) || err.status !== 422) return;
  return readFieldIssues(err.details).find((i) => i.field === field)?.message;
}

export function RekomendasiView() {
  const pengepul = useAiPengepul();
  return (
    <>
      <PageHeader
        title="Rekomendasi"
        description="Informasi pendukung, bukan keputusan otomatis"
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-10 lg:px-8">
        <p className="text-base text-ink-2">
          Hasil di halaman ini dibuat model AI dan berlabel{" "}
          <strong className="text-sim">DATA SIMULASI</strong>. Gunakan sebagai
          bahan pertimbangan; keputusan beli tetap di tangan Anda. AI tidak
          mengubah transaksi atau stok.
        </p>
        <StatusLayanan />
        <DaftarPengepulAi q={pengepul} />
        <BagianPeringkat daftar={pengepul.data?.pengepul} />
        <BagianPrediksi daftar={pengepul.data?.pengepul} />
      </div>
    </>
  );
}

/** Pesan saat layanan AI sedang cold start (bisa 30–45 detik). */
function SedangDinyalakan({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-start gap-3 rounded-card border border-line bg-surface p-4",
        className,
      )}
    >
      <Loader2
        className="mt-0.5 size-5 shrink-0 animate-spin text-brand motion-reduce:animate-none"
        aria-hidden
      />
      <div className="min-w-0">
        <p className="font-semibold text-ink">
          Layanan rekomendasi sedang dinyalakan
        </p>
        <p className="mt-0.5 text-sm text-ink-2">
          Setelah lama tidak dipakai, layanan perlu waktu untuk hidup lagi,
          biasanya kurang dari 1 menit. Tidak perlu menekan ulang. Pencatatan
          tetap bisa dipakai di menu lain.
        </p>
      </div>
    </div>
  );
}

function StatusLayanan() {
  const h = useAiHealth();
  const lama = useMenungguLama(h.isFetching);
  const ok = h.isSuccess && h.data.status === "ok";
  if (lama) return <SedangDinyalakan className="mt-5" />;
  return (
    <div
      role="status"
      className={cn(
        "mt-5 flex items-center gap-3 rounded-card border p-4",
        h.isPending
          ? "border-line bg-surface"
          : ok
            ? "border-brand/25 bg-brand-tint"
            : "border-warn/25 bg-warn-tint",
      )}
    >
      {h.isPending ? (
        <p className="flex items-center gap-2 text-base text-ink-2">
          <Loader2
            className="size-5 animate-spin motion-reduce:animate-none"
            aria-hidden
          />{" "}
          Memeriksa layanan rekomendasi…
        </p>
      ) : (
        <>
          {ok ? (
            <CircleCheck className="size-5 shrink-0 text-brand" aria-hidden />
          ) : (
            <CircleAlert className="size-5 shrink-0 text-warn" aria-hidden />
          )}
          <p className="min-w-0 flex-1 text-base text-ink">
            {ok
              ? "Layanan rekomendasi siap."
              : h.isError
                ? pesanAi(h.error)
                : h.data?.status === "model_tidak_tersedia"
                  ? "Model rekomendasi belum tersedia saat ini. Silakan coba lagi nanti."
                  : "Layanan rekomendasi belum siap."}
          </p>
          {!ok && (
            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCw className="size-4" aria-hidden />}
              onClick={() => h.refetch()}
            >
              Cek lagi
            </Button>
          )}
        </>
      )}
    </div>
  );
}

/** Daftar pengepul diperlukan kedua bagian; gagal di sini cukup ditampilkan sekali. */
function DaftarPengepulAi({ q }: { q: ReturnType<typeof useAiPengepul> }) {
  const lama = useMenungguLama(q.isFetching && !q.data);
  if (q.isError)
    return (
      <div className="mt-5">
        <Alert
          title="Daftar pengepul model belum bisa diambil"
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCw className="size-4" aria-hidden />}
              onClick={() => q.refetch()}
            >
              Coba lagi
            </Button>
          }
        >
          {pesanAi(q.error)}
        </Alert>
      </div>
    );
  if (lama && !q.data) return null; // StatusLayanan sudah menampilkan pesan cold start.
  return (
    <p className="mt-3 text-sm text-ink-2">
      Nama pengepul di bawah berasal dari daftar contoh model, belum dari daftar
      pengepul usaha Anda.
    </p>
  );
}

// ── Peringkat pengepul ───────────────────────────────────────────────────────

const OPSI_URUT: { value: AiUrut; label: string }[] = [
  { value: "biaya", label: "Biaya termurah" },
  { value: "rendemen", label: "Rendemen tertinggi" },
];

function BagianPeringkat({ daftar }: { daftar?: AiPengepul[] }) {
  const m = usePeringkatPengepul();
  const lama = useMenungguLama(m.isPending);
  const [urut, setUrut] = useState<AiUrut>("biaya");
  const [tawarBuka, setTawarBuka] = useState(false);
  const [tawar, setTawar] = useState<Record<string, string>>({});
  const [salah, setSalah] = useState<Record<string, string>>({});
  // Urutan nama dalam `penawaran` terakhir, untuk memetakan error "penawaran.N.harga_beli_kg".
  const [terkirim, setTerkirim] = useState<string[]>([]);

  function minta() {
    const isi = Object.entries(tawar).filter(([, v]) => v.trim() !== "");
    const err: Record<string, string> = {};
    for (const [nama, v] of isi) {
      const e = cekHarga(v);
      if (e) err[nama] = e;
    }
    setSalah(err);
    if (Object.keys(err).length) {
      setTawarBuka(true);
      return;
    }
    const penawaran = isi.map(([pengepul, v]) => ({
      pengepul,
      harga_beli_kg: parseAngka(v),
    }));
    setTerkirim(penawaran.map((p) => p.pengepul));
    m.mutate({ urut, ...(penawaran.length ? { penawaran } : {}) });
  }

  const salahServer = (nama: string) => {
    const i = terkirim.indexOf(nama);
    return i < 0
      ? undefined
      : pesanField(m.error, `penawaran.${i}.harga_beli_kg`);
  };
  const jumlahTawar = Object.values(tawar).filter((v) => v.trim()).length;

  return (
    <section className="mt-7" aria-labelledby="judul-peringkat">
      <h2 id="judul-peringkat" className="text-lg font-bold text-ink">
        Peringkat pengepul
      </h2>
      <p className="mt-0.5 text-sm text-ink-2">
        Membandingkan pengepul dari biaya untuk mendapat 1 kg padi pecah kulit
        (PK), yaitu harga gabah dibagi perkiraan rendemen.
      </p>

      <div className="mt-3 flex flex-col gap-3">
        <Segmented
          label="Urutkan peringkat"
          value={urut}
          onChange={(pilihan) => {
            if (pilihan === urut) return;
            setUrut(pilihan);
            m.reset();
          }}
          options={OPSI_URUT}
        />

        <div className="rounded-card border border-line bg-surface">
          <button
            type="button"
            aria-expanded={tawarBuka}
            onClick={() => setTawarBuka((b) => !b)}
            className="flex min-h-12 w-full items-center gap-3 px-4 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">
                Pakai harga tawaran hari ini
              </span>
              <span className="block text-sm text-ink-2">
                {jumlahTawar
                  ? `${jumlahTawar} pengepul memakai harga tawaran`
                  : "Boleh dilewati: kosong berarti memakai harga biasanya"}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "size-5 shrink-0 text-ink-2 transition-transform",
                tawarBuka && "rotate-180",
              )}
              aria-hidden
            />
          </button>
          {tawarBuka && (
            <div className="border-t border-line px-4 pt-3 pb-4">
              {!daftar ? (
                <Skeleton className="h-24" />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {daftar.map((p) => (
                    <Field
                      key={p.pengepul}
                      label={p.pengepul}
                      optional
                      error={salah[p.pengepul] ?? salahServer(p.pengepul)}
                      hint={`Biasanya ${formatRupiah(p.harga_tipikal)}/kg`}
                    >
                      {({ id, describedBy, invalid }) => (
                        <Input
                          id={id}
                          inputMode="decimal"
                          autoComplete="off"
                          prefix="Rp"
                          suffix="/kg"
                          placeholder={rapikanAngka(String(p.harga_tipikal))}
                          aria-describedby={describedBy}
                          aria-invalid={invalid}
                          value={tawar[p.pengepul] ?? ""}
                          onChange={(e) =>
                            setTawar((t) => ({
                              ...t,
                              [p.pengepul]: e.target.value,
                            }))
                          }
                          onBlur={(e) =>
                            setTawar((t) => ({
                              ...t,
                              [p.pengepul]: rapikanAngka(e.target.value),
                            }))
                          }
                        />
                      )}
                    </Field>
                  ))}
                </div>
              )}
              {jumlahTawar > 0 && (
                <Button
                  variant="danger-ghost"
                  size="sm"
                  className="mt-3"
                  onClick={() => (setTawar({}), setSalah({}))}
                >
                  Kosongkan semua harga tawaran
                </Button>
              )}
            </div>
          )}
        </div>

        {lama && <SedangDinyalakan />}
        {m.isError &&
          !(
            m.error instanceof ApiError &&
            m.error.status === 422 &&
            terkirim.some(salahServer)
          ) && (
            <Alert title="Peringkat belum bisa dibuat">
              {pesanAi(m.error)}
            </Alert>
          )}
        {m.data && <HasilPeringkat key={m.submittedAt} h={m.data} />}

        <Button
          variant={m.data ? "secondary" : "primary"}
          block
          loading={m.isPending}
          icon={<Lightbulb className="size-5" aria-hidden />}
          onClick={minta}
        >
          {m.isPending
            ? "Menyusun peringkat…"
            : m.data
              ? "Susun ulang peringkat"
              : "Susun peringkat"}
        </Button>
      </div>
    </section>
  );
}

function HasilPeringkat({ h }: { h: AiPeringkat }) {
  return (
    <BingkaiAi dasar={h}>
      <div className="flex flex-col gap-3">
        {h.catatan && (
          <Alert
            tone="warn"
            title={
              h.selisih_bermakna ? "Catatan" : "Selisih biaya belum bermakna"
            }
          >
            {h.catatan}
          </Alert>
        )}
        {h.catatan_harga.map((c, i) => (
          <Alert key={i} tone="warn" title="Harga di luar data contoh">
            {c}
          </Alert>
        ))}
        {h.ranking.length === 0 ? (
          <p className="text-base text-ink-2">
            Belum ada pengepul yang bisa diperingkat.
          </p>
        ) : (
          <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {h.ranking.map((r) => (
              <BarisPeringkat key={r.pengepul} r={r} urut={h.urut} />
            ))}
          </ol>
        )}
        {h.biaya_belum_termasuk && (
          <p className="text-sm text-ink-2">
            Biaya belum termasuk {h.biaya_belum_termasuk}.
          </p>
        )}
      </div>
      <Penjelasan hasil={h} />
    </BingkaiAi>
  );
}

function BarisPeringkat({ r, urut }: { r: AiPeringkatBaris; urut: AiUrut }) {
  const biaya = (
    <span className="num font-bold text-ink">
      {formatRupiah(r.biaya_per_kg_pk)}
      <span className="font-normal text-ink-2">/kg PK</span>
    </span>
  );
  const rendemen = (
    <span className="num font-bold text-ink">
      {formatRendemen(r.prediksi_rendemen)}
    </span>
  );
  return (
    <li className="flex gap-3 px-4 py-3">
      <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-bg text-sm font-bold text-ink">
        {r.rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-semibold text-ink">{r.pengepul}</p>
          {r.setara_terbaik && (
            <Badge tone="brand">Hampir sama dengan yang termurah</Badge>
          )}
        </div>
        <p className="mt-1 text-base">
          {urut === "biaya" ? biaya : <>Rendemen {rendemen}</>}
          <span className="ml-2 text-sm text-ink-2">
            {urut === "biaya" ? (
              <>
                kisaran {formatRupiah(r.rentang_biaya[0])}–
                {formatRupiah(r.rentang_biaya[1])}
              </>
            ) : (
              biaya
            )}
          </span>
        </p>
        <p className="mt-0.5 text-sm text-ink-2">
          {urut === "biaya" && (
            <>Rendemen {formatRendemen(r.prediksi_rendemen)} · </>
          )}
          Harga <span className="num">{formatRupiah(r.harga_beli_kg)}</span>/kg
          ({labelSumberHarga(r.sumber_harga)})
        </p>
      </div>
    </li>
  );
}

// ── Prediksi rendemen ────────────────────────────────────────────────────────

function BagianPrediksi({ daftar }: { daftar?: AiPengepul[] }) {
  const m = usePrediksiRendemen();
  const lama = useMenungguLama(m.isPending);
  const [nama, setNama] = useState("");
  const [harga, setHarga] = useState("");
  const [salah, setSalah] = useState<{ pengepul?: string; harga?: string }>({});

  function pilih(n: string) {
    if (n === nama) return;
    setNama(n);
    m.reset();
    setSalah((s) => ({ ...s, pengepul: undefined }));
    // Isi harga biasanya pengepul itu bila harga belum diketik sendiri.
    const p = daftar?.find((x) => x.pengepul === n);
    if (p && !harga.trim()) setHarga(rapikanAngka(String(p.harga_tipikal)));
  }

  function hitung(e: React.FormEvent) {
    e.preventDefault();
    const err = {
      pengepul: nama ? undefined : "Pilih pengepul",
      harga: cekHarga(harga),
    };
    setSalah(err);
    if (err.pengepul || err.harga) return;
    m.mutate({ pengepul: nama, harga_beli_kg: parseAngka(harga) });
  }

  const errPengepul = salah.pengepul ?? pesanField(m.error, "pengepul");
  const errHarga = salah.harga ?? pesanField(m.error, "harga_beli_kg");
  const terpasang = Boolean(
    pesanField(m.error, "pengepul") || pesanField(m.error, "harga_beli_kg"),
  );
  const tipikal = daftar?.find((x) => x.pengepul === nama)?.harga_tipikal;

  return (
    <section className="mt-9" aria-labelledby="judul-prediksi">
      <h2 id="judul-prediksi" className="text-lg font-bold text-ink">
        Prediksi rendemen
      </h2>
      <p className="mt-0.5 text-sm text-ink-2">
        Perkiraan persentase padi pecah kulit (PK) yang dihasilkan dari gabah
        satu nota pembelian.
      </p>

      <form onSubmit={hitung} noValidate className="mt-3 flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Pengepul" error={errPengepul}>
            {({ id, describedBy, invalid }) =>
              daftar ? (
                <Select
                  id={id}
                  aria-describedby={describedBy}
                  aria-invalid={invalid}
                  value={nama}
                  onChange={(e) => pilih(e.target.value)}
                >
                  <option value="">Pilih pengepul</option>
                  {daftar.map((p) => (
                    <option key={p.pengepul} value={p.pengepul}>
                      {p.pengepul}
                    </option>
                  ))}
                </Select>
              ) : (
                <Skeleton className="h-12" />
              )
            }
          </Field>
          <Field
            label="Harga beli gabah"
            error={errHarga}
            hint={tipikal ? `Biasanya ${formatRupiah(tipikal)}/kg` : undefined}
          >
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                inputMode="decimal"
                autoComplete="off"
                prefix="Rp"
                suffix="/kg"
                placeholder="7.300"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                onBlur={(e) => setHarga(rapikanAngka(e.target.value))}
              />
            )}
          </Field>
        </div>

        {lama && <SedangDinyalakan />}
        {m.isError && !terpasang && (
          <Alert title="Prediksi belum bisa dibuat">{pesanAi(m.error)}</Alert>
        )}
        {m.data && <HasilPrediksi key={m.submittedAt} h={m.data} />}

        <Button
          type="submit"
          variant={m.data ? "secondary" : "primary"}
          block
          loading={m.isPending}
          icon={<Lightbulb className="size-5" aria-hidden />}
        >
          {m.isPending
            ? "Menghitung prediksi…"
            : m.data
              ? "Hitung ulang"
              : "Hitung prediksi"}
        </Button>
      </form>
    </section>
  );
}

function HasilPrediksi({ h }: { h: AiPrediksi }) {
  return (
    <BingkaiAi dasar={h}>
      <div className="rounded-card border border-line bg-surface p-4">
        <p className="text-sm text-ink-2">
          Perkiraan rendemen gabah {h.pengepul} pada harga{" "}
          <span className="num">{formatRupiah(h.harga_beli_kg)}</span>/kg
        </p>
        <p className="num mt-1 text-3xl font-extrabold tracking-tight text-ink">
          {formatRendemen(h.prediksi_rendemen)}
        </p>
        <p className="mt-1 text-sm text-ink-2">
          Kemungkinan besar antara{" "}
          <span className="num font-semibold text-ink">
            {formatRendemen(h.rentang_95[0])}–{formatRendemen(h.rentang_95[1])}
          </span>{" "}
          (keyakinan 95%).
        </p>
      </div>
      {h.catatan && (
        <div className="mt-3">
          <Alert tone="warn" title="Perlu diperhatikan">
            {h.catatan}
          </Alert>
        </div>
      )}
    </BingkaiAi>
  );
}

// ── Penjelasan ───────────────────────────────────────────────────────────────

/** Penjelasan teks (§28). Teks cadangan dari layanan ditampilkan apa adanya. */
function Penjelasan({ hasil }: { hasil: AiPeringkat }) {
  const p = usePenjelasan();
  const [buka, setBuka] = useState(false);
  const lama = useMenungguLama(p.isPending);
  if (!buka)
    return (
      <Button
        variant="ghost"
        size="sm"
        className="mt-3"
        icon={<MessageSquareText className="size-4" aria-hidden />}
        onClick={() => {
          setBuka(true);
          p.mutate(hasil);
        }}
      >
        Jelaskan hasil ini
      </Button>
    );
  return (
    <div
      className="mt-3 rounded-card border border-line bg-surface p-4"
      aria-live="polite"
    >
      <p className="text-sm font-semibold text-ink-2">Penjelasan</p>
      {p.isPending ? (
        lama ? (
          <SedangDinyalakan className="mt-2" />
        ) : (
          <Skeleton className="mt-2 h-16" />
        )
      ) : p.isError ? (
        <div className="mt-2">
          <p className="text-base text-ink">
            Penjelasan belum bisa ditampilkan sekarang. Hasil peringkat tetap
            tersedia.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={() => p.mutate(hasil)}
          >
            Coba lagi
          </Button>
        </div>
      ) : (
        <p className="mt-1 text-base whitespace-pre-line text-ink">
          {p.data?.penjelasan}
        </p>
      )}
    </div>
  );
}
