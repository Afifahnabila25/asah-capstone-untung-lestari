"use client";
import { useState } from "react";
import { CircleCheck, CircleAlert, Lightbulb, Loader2, MessageSquareText, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/cn";
import type { AiHasil } from "@/types/contract";
import { HasilAi } from "./hasil-ai";
import { pesanAi, useAiHealth, useMenungguLama, usePenjelasan, usePeringkatPengepul, usePrediksiRendemen } from "./hooks";

export function RekomendasiView() {
  return (
    <>
      <PageHeader title="Rekomendasi" description="Informasi pendukung, bukan keputusan otomatis" />
      <div className="mx-auto max-w-3xl px-4 pt-4 pb-10 lg:px-8">
        <p className="text-base text-ink-2">
          Hasil di halaman ini dibuat model AI dari data yang tersedia dan berlabel <strong className="text-sim">DATA SIMULASI</strong>. Gunakan
          sebagai bahan pertimbangan; keputusan beli tetap di tangan Anda. AI tidak mengubah transaksi atau stok.
        </p>
        <StatusLayanan />
        <Bagian
          judul="Peringkat pengepul"
          ket="Pengepul dengan hasil gabah terbaik menurut model, diukur dari rendemen."
          mutasi={usePeringkatPengepul()}
        />
        <Bagian judul="Prediksi rendemen" ket="Perkiraan persentase beras yang dihasilkan dari gabah." mutasi={usePrediksiRendemen()} />
      </div>
    </>
  );
}

/** Pesan saat layanan AI sedang cold start (bisa 30–45 detik). */
function SedangDinyalakan({ className }: { className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex items-start gap-3 rounded-card border border-line bg-surface p-4", className)}>
      <Loader2 className="mt-0.5 size-5 shrink-0 animate-spin text-brand motion-reduce:animate-none" aria-hidden />
      <div className="min-w-0">
        <p className="font-semibold text-ink">Layanan rekomendasi sedang dinyalakan</p>
        <p className="mt-0.5 text-sm text-ink-2">
          Setelah lama tidak dipakai, layanan perlu waktu untuk hidup lagi, biasanya kurang dari 1 menit. Tidak perlu menekan ulang.
          Pencatatan tetap bisa dipakai di menu lain.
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
        h.isPending ? "border-line bg-surface" : ok ? "border-brand/25 bg-brand-tint" : "border-warn/25 bg-warn-tint",
      )}
    >
      {h.isPending ? (
        <p className="flex items-center gap-2 text-base text-ink-2">
          <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> Memeriksa layanan rekomendasi…
        </p>
      ) : (
        <>
          {ok ? <CircleCheck className="size-5 shrink-0 text-brand" aria-hidden /> : <CircleAlert className="size-5 shrink-0 text-warn" aria-hidden />}
          <p className="min-w-0 flex-1 text-base text-ink">
            {ok ? "Layanan rekomendasi siap." : h.isError ? pesanAi(h.error) : `Layanan rekomendasi: ${h.data?.status ?? "tidak diketahui"}.`}
          </p>
          {!ok && (
            <Button variant="secondary" size="sm" icon={<RotateCw className="size-4" aria-hidden />} onClick={() => h.refetch()}>
              Cek lagi
            </Button>
          )}
        </>
      )}
    </div>
  );
}

type Mutasi = {
  mutate: () => void;
  reset: () => void;
  data?: AiHasil;
  error: unknown;
  isPending: boolean;
  isError: boolean;
  submittedAt: number;
};

function Bagian({ judul, ket, mutasi }: { judul: string; ket: string; mutasi: Mutasi }) {
  const lama = useMenungguLama(mutasi.isPending);
  return (
    <section className="mt-7" aria-label={judul}>
      <h2 className="text-lg font-bold text-ink">{judul}</h2>
      <p className="mt-0.5 text-sm text-ink-2">{ket}</p>
      <div className="mt-3 flex flex-col gap-3">
        {lama && <SedangDinyalakan />}
        {mutasi.isError && <Alert title="Rekomendasi belum bisa dibuat">{pesanAi(mutasi.error)}</Alert>}
        {mutasi.data && (
          <HasilAi dataBasis={mutasi.data.data_basis} result={mutasi.data.result}>
            <Penjelasan key={mutasi.submittedAt} hasil={mutasi.data.result} />
          </HasilAi>
        )}
        <Button
          variant={mutasi.data ? "secondary" : "primary"}
          block
          loading={mutasi.isPending}
          icon={<Lightbulb className="size-5" aria-hidden />}
          onClick={() => mutasi.mutate()}
        >
          {mutasi.isPending ? "Meminta rekomendasi…" : mutasi.data ? "Minta ulang" : "Minta rekomendasi"}
        </Button>
      </div>
    </section>
  );
}

/** Penjelasan teks (§28). Teks fallback dari BE ditampilkan apa adanya. */
function Penjelasan({ hasil }: { hasil: unknown }) {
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
    <div className="mt-3 rounded-card border border-line bg-surface p-4" aria-live="polite">
      <p className="text-sm font-semibold text-ink-2">Penjelasan</p>
      {p.isPending ? (
        lama ? (
          <SedangDinyalakan className="mt-2" />
        ) : (
          <Skeleton className="mt-2 h-16" />
        )
      ) : p.isError ? (
        <div className="mt-2">
          <p className="text-base text-ink">{pesanAi(p.error)}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => p.mutate(hasil)}>
            Coba lagi
          </Button>
        </div>
      ) : (
        <p className="mt-1 text-base whitespace-pre-line text-ink">{p.data?.text}</p>
      )}
    </div>
  );
}
