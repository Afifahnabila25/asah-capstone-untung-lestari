"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/client";
import { applyServerErrors, pesanError } from "@/lib/api/errors";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggalPanjang, hariIni, parseAngka, rapikanAngka } from "@/lib/format";
import { useCreateBiaya } from "./hooks";
import { JENIS_BIAYA, labelJenis } from "./jenis";
import { biayaSchema, keRequest, type BiayaValues } from "./schema";

export function BiayaForm() {
  const router = useRouter();
  const toast = useToast();
  const create = useCreateBiaya();
  const [gagal, setGagal] = useState<string | null>(null);

  const form = useForm<BiayaValues>({
    resolver: zodResolver(biayaSchema),
    defaultValues: { tanggal: hariIni(), jenis_biaya: "", jumlah: "", keterangan: "" },
    mode: "onTouched",
  });
  const { register, control, formState, setValue } = form;
  const { errors } = formState;
  const [tanggal, jenis, jumlah] = useWatch({ control, name: ["tanggal", "jenis_biaya", "jumlah"] });
  const rp = parseAngka(jumlah);

  const onSubmit = form.handleSubmit((v) => {
    setGagal(null);
    create.mutate(keRequest(v), {
      onSuccess: (d) => {
        toast("success", `Biaya ${labelJenis(d.jenis_biaya).toLowerCase()} ${formatRupiah(d.jumlah)} tersimpan.`);
        router.replace("/biaya");
      },
      onError: (err) => {
        if (err instanceof ApiError && err.status === 401) return;
        const dipasang = applyServerErrors(err, form.setError);
        setGagal(dipasang ? "Ada isian yang perlu diperbaiki. Lihat tanda merah di bawah." : pesanError(err));
        if (!dipasang) toast("error", "Biaya belum tersimpan");
      },
    });
  });

  const errJenis = errors.jenis_biaya?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-dvh flex-col lg:min-h-0">
      <PageHeader title="Catat Biaya" backHref="/biaya" backLabel="Batal, kembali ke daftar biaya" narrow />

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-8 lg:px-8">
        {gagal && (
          <div className="mb-5">
            <Alert title="Biaya belum tersimpan">{gagal} Isian Anda masih ada, tinggal perbaiki lalu kirim ulang.</Alert>
          </div>
        )}

        <div className="flex flex-col gap-5">
          <Field
            label="Tanggal"
            error={errors.tanggal?.message}
            hint={/^\d{4}-\d{2}-\d{2}$/.test(tanggal ?? "") ? formatTanggalPanjang(tanggal) : undefined}
          >
            {({ id, describedBy, invalid }) => (
              <Input id={id} type="date" max={hariIni()} aria-describedby={describedBy} aria-invalid={invalid} {...register("tanggal")} />
            )}
          </Field>

          <fieldset aria-describedby={errJenis ? "jenis-err" : undefined}>
            <legend className="mb-1.5 text-sm font-semibold text-ink">Jenis biaya</legend>
            <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3">
              {JENIS_BIAYA.map((j) => {
                const on = jenis === j.value;
                return (
                  <label
                    key={j.value}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center justify-center rounded-control border px-3 text-center text-base font-semibold transition-[background-color,border-color,color] duration-150",
                      "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-brand/20",
                      on
                        ? "border-brand bg-brand-tint text-brand"
                        : errJenis
                          ? "border-danger bg-surface text-ink"
                          : "border-line-strong bg-surface text-ink hover:border-ink-3",
                    )}
                  >
                    <input type="radio" value={j.value} className="sr-only" {...register("jenis_biaya")} />
                    {j.label}
                  </label>
                );
              })}
            </div>
            {errJenis && (
              <p id="jenis-err" className="mt-1.5 flex items-start gap-1.5 text-sm text-danger" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {errJenis}
              </p>
            )}
          </fieldset>

          <Field label="Jumlah" error={errors.jumlah?.message}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                prefix="Rp"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                {...register("jumlah", { onBlur: (e) => setValue("jumlah", rapikanAngka(e.target.value)) })}
              />
            )}
          </Field>

          <Field label="Keterangan" optional error={errors.keterangan?.message}>
            {({ id, describedBy, invalid }) => (
              <Textarea
                id={id}
                rows={3}
                placeholder={jenis === "lainnya" ? "Contoh: ganti karung bocor" : "Contoh: 3 orang bongkar muat"}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                {...register("keterangan")}
              />
            )}
          </Field>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-line bg-surface/97 pb-[env(safe-area-inset-bottom)] shadow-sheet backdrop-blur-sm lg:static lg:mx-auto lg:w-full lg:max-w-2xl lg:border-0 lg:bg-transparent lg:px-8 lg:pb-0 lg:shadow-none lg:backdrop-blur-none">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-5 lg:py-4 lg:shadow-card">
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="text-sm text-ink-2">{jenis ? labelJenis(jenis) : "Biaya"}</p>
            <p className="num truncate text-lg font-bold text-ink">{rp > 0 ? formatRupiah(Math.round(rp)) : "Rp 0"}</p>
          </div>
          <Button type="submit" loading={create.isPending} className="min-w-32">
            {create.isPending ? "Menyimpan…" : "Simpan"}
          </Button>
        </div>
      </div>
    </form>
  );
}
