"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { Alert } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api/client";
import { applyServerErrors, pesanError } from "@/lib/api/errors";
import type { Pabrik, Pengepul } from "@/types/contract";
import { useSimpanKontak, type JenisKontak } from "./hooks";
import { LABEL_KONTAK } from "./kontak";

const skema = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi").max(100, "Nama maksimal 100 huruf"),
  alamat: z.string().trim().max(200, "Alamat maksimal 200 huruf"),
  no_telepon: z
    .string()
    .trim()
    .refine((s) => s === "" || /^[+\d][\d\s-]{5,19}$/.test(s), "Isi nomor telepon dengan angka, contoh 0812 3456 7890"),
});
type Nilai = z.infer<typeof skema>;

/** Form tambah/ubah pengepul atau pabrik di lembar bawah. Field persis kontrak §12. */
export function KontakFormSheet({
  jenis,
  open,
  onClose,
  awal,
  onTersimpan,
}: {
  jenis: JenisKontak;
  open: boolean;
  onClose: () => void;
  awal?: Pengepul | Pabrik;
  onTersimpan?: (k: Pengepul | Pabrik) => void;
}) {
  const L = LABEL_KONTAK[jenis];
  const simpan = useSimpanKontak(jenis);
  return (
    <Sheet open={open} onClose={() => !simpan.isPending && onClose()} title={awal ? `Ubah ${L.satu}` : `Tambah ${L.satu}`}>
      {open && <IsiForm jenis={jenis} awal={awal} simpan={simpan} onClose={onClose} onTersimpan={onTersimpan} />}
    </Sheet>
  );
}

function IsiForm({
  jenis,
  awal,
  simpan,
  onClose,
  onTersimpan,
}: {
  jenis: JenisKontak;
  awal?: Pengepul | Pabrik;
  simpan: ReturnType<typeof useSimpanKontak>;
  onClose: () => void;
  onTersimpan?: (k: Pengepul | Pabrik) => void;
}) {
  const L = LABEL_KONTAK[jenis];
  const toast = useToast();
  const [gagal, setGagal] = useState<string | null>(null);
  const form = useForm<Nilai>({
    resolver: zodResolver(skema),
    defaultValues: { nama: awal?.nama ?? "", alamat: awal?.alamat ?? "", no_telepon: awal?.no_telepon ?? "" },
    mode: "onTouched",
  });
  const { errors } = form.formState;

  const kirim = form.handleSubmit((v) => {
    setGagal(null);
    simpan.mutate(
      { id: awal?.id, body: { nama: v.nama, alamat: v.alamat, no_telepon: v.no_telepon } },
      {
        onSuccess: (k) => {
          toast("success", awal ? `Data ${k.nama} diperbarui.` : `${k.nama} ditambahkan.`);
          onTersimpan?.(k);
          onClose();
        },
        onError: (err) => {
          if (err instanceof ApiError && err.status === 401) return;
          const dipasang = applyServerErrors(err, form.setError);
          setGagal(dipasang ? "Ada isian yang perlu diperbaiki." : pesanError(err));
        },
      },
    );
  });

  return (
    <form onSubmit={kirim} noValidate className="flex flex-col gap-4 pb-2">
      {gagal && <Alert title="Belum tersimpan">{gagal} Isian Anda masih ada.</Alert>}
      <Field label="Nama" error={errors.nama?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} autoComplete="off" placeholder={L.contohNama} aria-describedby={describedBy} aria-invalid={invalid} {...form.register("nama")} />
        )}
      </Field>
      <Field label="Alamat" optional error={errors.alamat?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} autoComplete="off" placeholder="Contoh: Desa Sumberejo, Malang" aria-describedby={describedBy} aria-invalid={invalid} {...form.register("alamat")} />
        )}
      </Field>
      <Field label="No. telepon" optional error={errors.no_telepon?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} type="tel" inputMode="tel" autoComplete="off" placeholder="0812 3456 7890" aria-describedby={describedBy} aria-invalid={invalid} {...form.register("no_telepon")} />
        )}
      </Field>
      <Button type="submit" block loading={simpan.isPending} className="mt-1">
        {simpan.isPending ? "Menyimpan…" : awal ? "Simpan perubahan" : `Tambah ${L.satu}`}
      </Button>
    </form>
  );
}
