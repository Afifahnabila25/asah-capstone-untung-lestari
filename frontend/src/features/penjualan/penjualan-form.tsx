"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { applyServerErrors, pesanError } from "@/lib/api/errors";
import { formatKg, formatRupiah, formatTanggalPanjang, hariIni, parseAngka, rapikanAngka } from "@/lib/format";
import { usePabrikList } from "@/features/master/hooks";
import { KontakFormSheet } from "@/features/master/kontak-form";
import { useStok } from "@/features/stok/hooks";
import type { PenjualanDetail } from "@/types/contract";
import { useCreatePenjualan, useUbahPenjualan } from "./hooks";
import { keRequest, penjualanSchema, type PenjualanValues } from "./schema";

/** Pesan 409 INSUFFICIENT_STOCK (kontrak §19.2) dengan angka dari server. */
function pesanStok(err: unknown) {
  if (!(err instanceof ApiError) || err.code !== "INSUFFICIENT_STOCK") return null;
  const d = err.details as { requested?: number; available?: number } | null;
  if (typeof d?.requested !== "number" || typeof d?.available !== "number") return `${err.message}.`;
  return `Stok Padi PK tidak cukup: diminta ${formatKg(d.requested)}, tersedia ${formatKg(d.available)}.`;
}

/** Form catat penjualan; dengan `ubah` menjadi form ubah penjualan itu (PUT, kontrak §31). */
export function PenjualanForm({ ubah }: { ubah?: PenjualanDetail } = {}) {
  const router = useRouter();
  const toast = useToast();
  const create = useCreatePenjualan();
  const perbarui = useUbahPenjualan(ubah?.id ?? 0);
  const simpan = ubah ? perbarui : create;
  const pabrik = usePabrikList();
  const stok = useStok();
  const [tambahPabrik, setTambahPabrik] = useState(false);
  const [gagal, setGagal] = useState<string | null>(null);

  const form = useForm<PenjualanValues>({
    resolver: zodResolver(penjualanSchema),
    defaultValues: ubah
      ? {
          tanggal: ubah.tanggal,
          pabrik_id: String(ubah.pabrik_id),
          berat_pk: rapikanAngka(String(ubah.berat_pk)),
          harga_per_kg: rapikanAngka(String(ubah.harga_per_kg)),
          catatan: ubah.catatan ?? "",
        }
      : { tanggal: hariIni(), pabrik_id: "", berat_pk: "", harga_per_kg: "", catatan: "" },
    mode: "onTouched",
  });
  const { register, control, formState, setValue } = form;
  const { errors } = formState;
  const [tanggal, berat, harga] = useWatch({ control, name: ["tanggal", "berat_pk", "harga_per_kg"] });

  const kg = parseAngka(berat);
  const rp = parseAngka(harga);
  const total = kg > 0 && rp > 0 ? Math.round(kg * rp) : null;
  // Saat mengubah, berat penjualan ini sendiri kembali menjadi stok yang bisa dipakai.
  const tersedia = stok.data ? stok.data.stok_tersedia + (ubah?.berat_pk ?? 0) : undefined;
  // Hanya peringatan: keputusan akhir ada di server karena stok bisa berubah.
  const lebih = tersedia !== undefined && kg > tersedia;

  const onSubmit = form.handleSubmit((v) => {
    setGagal(null);
    const opsi = {
      onError: (err: unknown) => {
        if (err instanceof ApiError && err.status === 401) return;
        const dipasang = applyServerErrors(err, form.setError);
        setGagal(pesanStok(err) ?? (dipasang ? "Ada isian yang perlu diperbaiki. Lihat tanda merah di bawah." : pesanError(err)));
        if (!dipasang) toast("error", ubah ? "Perubahan belum tersimpan" : "Penjualan belum tersimpan");
      },
    };
    if (ubah) {
      perbarui.mutate(keRequest(v), {
        ...opsi,
        onSuccess: () => {
          toast("success", "Penjualan diperbarui. Stok Padi PK disesuaikan.");
          router.replace(`/penjualan/${ubah.id}`);
        },
      });
      return;
    }
    create.mutate(keRequest(v), {
      onSuccess: (data) => {
        router.replace(`/penjualan/${data.id}?baru=1&sisa=${data.stok_tersisa}`);
      },
      ...opsi,
    });
  });

  const angkaProps = (name: "berat_pk" | "harga_per_kg") =>
    register(name, { onBlur: (e) => setValue(name, rapikanAngka(e.target.value)) });

  return (
    <>
    <form onSubmit={onSubmit} noValidate className="flex min-h-dvh flex-col lg:min-h-0">
      <PageHeader
        title={ubah ? "Ubah Penjualan" : "Catat Penjualan Padi PK"}
        backHref={ubah ? `/penjualan/${ubah.id}` : "/penjualan"}
        backLabel={ubah ? "Batal, kembali ke detail penjualan" : "Batal, kembali ke daftar penjualan"}
        narrow
      />

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-8 lg:px-8">
        {gagal && (
          <div className="mb-5">
            <Alert title={ubah ? "Perubahan belum tersimpan" : "Penjualan belum tersimpan"}>{gagal} Isian Anda masih ada, tinggal perbaiki lalu kirim ulang.</Alert>
          </div>
        )}
        {pabrik.isError && (
          <div className="mb-5">
            <Alert
              title="Daftar pabrik belum termuat"
              action={
                <Button size="sm" variant="secondary" onClick={() => pabrik.refetch()}>
                  Muat ulang
                </Button>
              }
            >
              {pesanError(pabrik.error)}
            </Alert>
          </div>
        )}
        {pabrik.isSuccess && pabrik.data.length === 0 && (
          <div className="mb-5">
            <Alert tone="warn" title="Belum ada pabrik">
              Gunakan tombol Tambah pabrik baru di bawah pilihan pabrik.
            </Alert>
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-3 gap-y-5">
          <Field
            label="Tanggal penjualan"
            className="col-span-2"
            error={errors.tanggal?.message}
            hint={/^\d{4}-\d{2}-\d{2}$/.test(tanggal ?? "") ? formatTanggalPanjang(tanggal) : undefined}
          >
            {({ id, describedBy, invalid }) => (
              <Input id={id} type="date" max={hariIni()} aria-describedby={describedBy} aria-invalid={invalid} {...register("tanggal")} />
            )}
          </Field>
          <Field label="Pabrik pembeli" className="col-span-2" error={errors.pabrik_id?.message}>
            {({ id, describedBy, invalid }) => (
              <Controller
                control={control}
                name="pabrik_id"
                render={({ field }) => (
                  <Select id={id} aria-describedby={describedBy} aria-invalid={invalid} disabled={pabrik.isPending} {...field}>
                    <option value="">{pabrik.isPending ? "Memuat pabrik…" : "Pilih pabrik"}</option>
                    {(pabrik.data ?? []).map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.nama}
                      </option>
                    ))}
                  </Select>
                )}
              />
            )}
          </Field>
          <div className="-mt-3 col-span-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<Plus className="size-4" aria-hidden />}
              disabled={simpan.isPending}
              onClick={() => setTambahPabrik(true)}
            >
              Tambah pabrik baru
            </Button>
          </div>
          <Field
            label="Berat Padi PK"
            className="col-span-2 min-[400px]:col-span-1"
            error={errors.berat_pk?.message}
            hint={tersedia !== undefined ? (ubah ? `Bisa dipakai: ${formatKg(tersedia)} (termasuk penjualan ini)` : `Stok: ${formatKg(tersedia)}`) : undefined}
          >
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                suffix="kg"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                {...angkaProps("berat_pk")}
              />
            )}
          </Field>
          <Field label="Harga per kg" className="col-span-2 min-[400px]:col-span-1" error={errors.harga_per_kg?.message}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                prefix="Rp"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                {...angkaProps("harga_per_kg")}
              />
            )}
          </Field>
        </div>

        {lebih && (
          <div className="mt-4">
            <Alert tone="warn" title="Melebihi stok">
              Stok tercatat hanya {formatKg(tersedia)}. Kurangi beratnya, atau catat dulu hasil giling yang belum masuk.
            </Alert>
          </div>
        )}

        <Field label="Catatan" optional error={errors.catatan?.message} className="mt-6">
          {({ id, describedBy, invalid }) => (
            <Textarea
              id={id}
              rows={3}
              placeholder="Contoh: 10 karung @50 kg"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              {...register("catatan")}
            />
          )}
        </Field>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-line bg-surface/97 pb-[env(safe-area-inset-bottom)] shadow-sheet backdrop-blur-sm lg:static lg:mx-auto lg:w-full lg:max-w-2xl lg:border-0 lg:bg-transparent lg:px-8 lg:pb-0 lg:shadow-none lg:backdrop-blur-none">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-5 lg:py-4 lg:shadow-card">
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="text-sm text-ink-2">Total perkiraan</p>
            <p className="num truncate text-lg font-bold text-ink">{total !== null ? formatRupiah(total) : "Rp 0"}</p>
          </div>
          <Button type="submit" loading={simpan.isPending} className="min-w-32">
            {simpan.isPending ? "Menyimpan…" : ubah ? "Simpan perubahan" : "Simpan"}
          </Button>
        </div>
      </div>
    </form>
    <KontakFormSheet
      jenis="pabrik"
      open={tambahPabrik}
      onClose={() => setTambahPabrik(false)}
      onTersimpan={(kontak) => {
        setValue("pabrik_id", String(kontak.id), { shouldDirty: true, shouldValidate: true });
      }}
    />
    </>
  );
}
