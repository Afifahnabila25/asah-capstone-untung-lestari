"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useFieldArray, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, Users } from "lucide-react";
import { Button, dangerGhostClasses } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Alert } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { applyServerErrors, pesanError } from "@/lib/api/errors";
import { formatKg, formatRupiah, formatTanggalPanjang, hariIni, parseAngka, rapikanAngka } from "@/lib/format";
import { usePengepulList } from "@/features/master/hooks";
import { KontakFormSheet } from "@/features/master/kontak-form";
import type { PembelianDetail } from "@/types/contract";
import { useCreatePembelian, useUbahPembelian } from "./hooks";
import { barisKosong, keRequest, pembelianSchema, type PembelianValues } from "./schema";

function hitung(berat: string, harga: string) {
  const b = parseAngka(berat);
  const h = parseAngka(harga);
  return Number.isFinite(b) && Number.isFinite(h) && b > 0 && h > 0 ? { kg: b, rp: Math.round(b * h) } : null;
}

/** Nilai form dari pembelian tersimpan (mode ubah). Setiap lot = satu baris pengepul (§13.2). */
function dariDetail(d: PembelianDetail): PembelianValues {
  return {
    tanggal: d.tanggal,
    tipe_nota: d.tipe_nota,
    pengepul: d.lots.map((l) => ({
      pengepul_id: String(l.pengepul_id),
      berat_gabah: rapikanAngka(String(l.berat_gabah)),
      harga_per_kg: rapikanAngka(String(l.harga_per_kg)),
    })),
    catatan: d.catatan ?? "",
  };
}

/** Form catat pembelian; dengan `ubah` menjadi form ubah pembelian itu (PUT, kontrak §31). */
export function PembelianForm({ ubah }: { ubah?: PembelianDetail } = {}) {
  const router = useRouter();
  const toast = useToast();
  const create = useCreatePembelian();
  const perbarui = useUbahPembelian(ubah?.id ?? 0);
  const simpan = ubah ? perbarui : create;
  const pengepul = usePengepulList();
  // Saat mengubah, pengepul yang sudah tercatat tetap bisa dipilih walau tidak aktif lagi.
  const tercatat = new Set((ubah?.lots ?? []).map((l) => l.pengepul_id));
  const aktif = (pengepul.data ?? []).filter((p) => p.status === "aktif" || tercatat.has(p.id));
  const [konfirmTunggal, setKonfirmTunggal] = useState(false);
  const [barisTambahPengepul, setBarisTambahPengepul] = useState<string | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);

  const form = useForm<PembelianValues>({
    resolver: zodResolver(pembelianSchema),
    defaultValues: ubah ? dariDetail(ubah) : { tanggal: hariIni(), tipe_nota: "tunggal", pengepul: [{ ...barisKosong }], catatan: "" },
    mode: "onTouched",
  });
  const { register, control, formState, setValue, getValues } = form;
  const { errors } = formState;
  const rows = useFieldArray({ control, name: "pengepul" });
  const tipe = useWatch({ control, name: "tipe_nota" });
  const tanggal = useWatch({ control, name: "tanggal" });

  function gantiTipe(t: PembelianValues["tipe_nota"]) {
    if (t === tipe) return;
    if (t === "gabungan") {
      setValue("tipe_nota", "gabungan");
      if (rows.fields.length < 2) rows.append({ ...barisKosong }, { shouldFocus: false });
      return;
    }
    const lain = getValues("pengepul").slice(1);
    const terisi = lain.some((r) => r.pengepul_id || r.berat_gabah || r.harga_per_kg);
    if (terisi) setKonfirmTunggal(true);
    else jadiTunggal();
  }
  function jadiTunggal() {
    const n = getValues("pengepul").length;
    for (let i = n - 1; i >= 1; i--) rows.remove(i);
    setValue("tipe_nota", "tunggal");
    form.clearErrors("pengepul");
    setKonfirmTunggal(false);
  }

  const onSubmit = form.handleSubmit((v) => {
    setGagal(null);
    simpan.mutate(keRequest(v), {
      onSuccess: (data) => {
        if (ubah) {
          toast("success", "Pembelian diperbarui. Lot ikut disesuaikan.");
          router.replace(`/pembelian/${ubah.id}`);
        } else router.replace(`/pembelian/${data.id}?baru=1`);
      },
      onError: (err) => {
        const dipasang = applyServerErrors(err, form.setError);
        if (err instanceof ApiError && err.status === 401) return;
        setGagal(dipasang ? "Ada isian yang perlu diperbaiki. Lihat tanda merah di bawah." : pesanError(err));
        if (!dipasang) toast("error", "Pembelian belum tersimpan");
      },
    });
  });

  const angkaProps = (name: `pengepul.${number}.berat_gabah` | `pengepul.${number}.harga_per_kg`) =>
    register(name, { onBlur: (e) => setValue(name, rapikanAngka(e.target.value)) });

  return (
    <>
    <form onSubmit={onSubmit} noValidate className="flex min-h-dvh flex-col lg:min-h-0">
      <PageHeader
        title={ubah ? "Ubah Pembelian" : "Catat Pembelian Gabah"}
        backHref={ubah ? `/pembelian/${ubah.id}` : "/pembelian"}
        backLabel={ubah ? "Batal, kembali ke detail pembelian" : "Batal, kembali ke daftar pembelian"}
        narrow
      />

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-8 lg:px-8">
        {gagal && (
          <div className="mb-5">
            <Alert title={ubah ? "Perubahan belum tersimpan" : "Pembelian belum tersimpan"}>{gagal} Isian Anda masih ada, tinggal kirim ulang.</Alert>
          </div>
        )}

        <div className="flex flex-col gap-5">
          <Field
            label="Tanggal pembelian"
            error={errors.tanggal?.message}
            hint={/^\d{4}-\d{2}-\d{2}$/.test(tanggal ?? "") ? formatTanggalPanjang(tanggal) : undefined}
          >
            {({ id, describedBy, invalid }) => (
              <Input id={id} type="date" max={hariIni()} aria-describedby={describedBy} aria-invalid={invalid} {...register("tanggal")} />
            )}
          </Field>

          <div className="flex flex-col gap-1.5">
            <span id="tipe-label" className="text-sm font-semibold text-ink">
              Gabah dari
            </span>
            <Segmented
              label="Gabah dari"
              value={tipe}
              onChange={gantiTipe}
              options={[
                { value: "tunggal", label: "Satu pengepul" },
                { value: "gabungan", label: "Beberapa pengepul" },
              ]}
            />
            <p className="text-sm text-ink-2">
              {tipe === "tunggal" ? "Nota tunggal: satu pengepul, satu lot." : "Nota gabungan: tiap pengepul menjadi lot sendiri."}
            </p>
          </div>
        </div>

        {pengepul.isError && (
          <div className="mt-5">
            <Alert
              title="Daftar pengepul belum termuat"
              action={
                <Button size="sm" variant="secondary" onClick={() => pengepul.refetch()}>
                  Muat ulang
                </Button>
              }
            >
              {pesanError(pengepul.error)}
            </Alert>
          </div>
        )}
        {pengepul.isSuccess && aktif.length === 0 && (
          <div className="mt-5">
            <Alert tone="warn" title="Belum ada pengepul aktif">
              Gunakan tombol Tambah pengepul baru pada baris pembelian.
            </Alert>
          </div>
        )}

        <ol className="mt-6 flex flex-col gap-4">
          {rows.fields.map((f, i) => {
            const e = errors.pengepul?.[i];
            return (
              <li key={f.id} className="rounded-card border border-line bg-surface p-4 shadow-card">
                <div className="mb-3 flex min-h-8 items-center justify-between">
                  <h2 className="text-base font-bold text-ink">{tipe === "gabungan" ? `Pengepul ${i + 1}` : "Pengepul"}</h2>
                  {tipe === "gabungan" && rows.fields.length > 2 && (
                    <button
                      type="button"
                      onClick={() => rows.remove(i)}
                      className={`-mr-2 flex h-10 items-center gap-1.5 rounded-control px-2.5 text-sm font-semibold ${dangerGhostClasses}`}
                    >
                      <Trash2 className="size-4" aria-hidden /> Hapus baris
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                  <Field label="Nama pengepul" error={e?.pengepul_id?.message} className="col-span-2">
                    {({ id, describedBy, invalid }) => (
                      <Controller
                        control={control}
                        name={`pengepul.${i}.pengepul_id`}
                        render={({ field }) => (
                          <Select id={id} aria-describedby={describedBy} aria-invalid={invalid} disabled={pengepul.isPending} {...field}>
                            <option value="">{pengepul.isPending ? "Memuat pengepul…" : "Pilih pengepul"}</option>
                            {aktif.map((p) => (
                              <option key={p.id} value={String(p.id)}>
                                {p.nama}
                                {p.alamat ? ` — ${p.alamat}` : ""}
                              </option>
                            ))}
                          </Select>
                        )}
                      />
                    )}
                  </Field>
                  <div className="-mt-2 col-span-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Plus className="size-4" aria-hidden />}
                      disabled={simpan.isPending}
                      onClick={() => setBarisTambahPengepul(f.id)}
                    >
                      Tambah pengepul baru
                    </Button>
                  </div>
                  <Field label="Berat gabah" error={e?.berat_gabah?.message} className="col-span-2 min-[400px]:col-span-1">
                    {({ id, describedBy, invalid }) => (
                      <Input
                        id={id}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="0"
                        suffix="kg"
                        aria-describedby={describedBy}
                        aria-invalid={invalid}
                        {...angkaProps(`pengepul.${i}.berat_gabah`)}
                      />
                    )}
                  </Field>
                  <Field label="Harga per kg" error={e?.harga_per_kg?.message} className="col-span-2 min-[400px]:col-span-1">
                    {({ id, describedBy, invalid }) => (
                      <Input
                        id={id}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="0"
                        prefix="Rp"
                        aria-describedby={describedBy}
                        aria-invalid={invalid}
                        {...angkaProps(`pengepul.${i}.harga_per_kg`)}
                      />
                    )}
                  </Field>
                </div>
                {tipe === "gabungan" && <SubtotalBaris control={control} index={i} />}
              </li>
            );
          })}
        </ol>

        {errors.pengepul?.root?.message || errors.pengepul?.message ? (
          <p className="mt-3 text-sm font-medium text-danger" role="alert">
            {errors.pengepul?.root?.message ?? errors.pengepul?.message}
          </p>
        ) : null}

        {tipe === "gabungan" && (
          <Button
            variant="secondary"
            block
            className="mt-4 border-dashed"
            icon={<Plus className="size-5" aria-hidden />}
            onClick={() => rows.append({ ...barisKosong })}
          >
            Tambah baris pengepul
          </Button>
        )}

        <Field label="Catatan" optional error={errors.catatan?.message} className="mt-6">
          {({ id, describedBy, invalid }) => (
            <Textarea
              id={id}
              rows={3}
              placeholder="Contoh: gabah agak basah, diantar truk Pak Darmo"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              {...register("catatan")}
            />
          )}
        </Field>
      </div>

      <FooterTotal control={control} saving={simpan.isPending} ubah={Boolean(ubah)} />

      <Sheet
        open={konfirmTunggal}
        onClose={() => setKonfirmTunggal(false)}
        title="Ganti ke satu pengepul?"
        description="Baris pengepul ke-2 dan seterusnya akan dihapus dari nota ini."
      >
        <div className="flex flex-col gap-2.5 pt-2 pb-1">
          <Button variant="danger" block onClick={jadiTunggal}>
            Ya, hapus baris lainnya
          </Button>
          <Button variant="secondary" block onClick={() => setKonfirmTunggal(false)}>
            Batal, tetap beberapa pengepul
          </Button>
        </div>
      </Sheet>
    </form>
    <KontakFormSheet
      jenis="pengepul"
      open={barisTambahPengepul !== null}
      onClose={() => setBarisTambahPengepul(null)}
      onTersimpan={(kontak) => {
        const indeks = rows.fields.findIndex((baris) => baris.id === barisTambahPengepul);
        if (indeks >= 0) {
          setValue(`pengepul.${indeks}.pengepul_id`, String(kontak.id), { shouldDirty: true, shouldValidate: true });
        }
      }}
    />
    </>
  );
}

function SubtotalBaris({ control, index }: { control: Control<PembelianValues>; index: number }) {
  const row = useWatch({ control, name: `pengepul.${index}` });
  const t = row ? hitung(row.berat_gabah, row.harga_per_kg) : null;
  return (
    <p className="num mt-3 flex justify-between border-t border-line pt-3 text-sm text-ink-2">
      <span>Perkiraan baris ini</span>
      <span className="font-semibold text-ink">{t ? formatRupiah(t.rp) : "—"}</span>
    </p>
  );
}

/** Total perkiraan yang ikut berubah saat mengetik. Angka final dari server setelah disimpan. */
function FooterTotal({ control, saving, ubah }: { control: Control<PembelianValues>; saving: boolean; ubah?: boolean }) {
  const rows = useWatch({ control, name: "pengepul" }) ?? [];
  const totals = rows.map((r) => hitung(r.berat_gabah, r.harga_per_kg));
  const kg = totals.reduce((s, t) => s + (t?.kg ?? 0), 0);
  const rp = totals.reduce((s, t) => s + (t?.rp ?? 0), 0);
  const ada = totals.some(Boolean);
  return (
    <div className="sticky bottom-0 z-20 border-t border-line bg-surface/97 pb-[env(safe-area-inset-bottom)] shadow-sheet backdrop-blur-sm lg:static lg:mx-auto lg:w-full lg:max-w-2xl lg:border-0 lg:bg-transparent lg:px-8 lg:pb-0 lg:shadow-none lg:backdrop-blur-none">
      <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-5 lg:py-4 lg:shadow-card">
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-sm text-ink-2">
            Total perkiraan{rows.length > 1 && <span className="inline-flex items-center gap-1"> · <Users className="size-3.5" aria-hidden />{rows.length}</span>}
          </p>
          <p className="num truncate text-lg font-bold text-ink">{ada ? formatRupiah(rp) : "Rp 0"}</p>
          <p className="num truncate text-sm text-ink-2">{ada ? formatKg(kg) : "0 kg"} gabah</p>
        </div>
        <Button type="submit" loading={saving} className="min-w-32">
          {saving ? "Menyimpan…" : ubah ? "Simpan perubahan" : "Simpan"}
        </Button>
      </div>
    </div>
  );
}
