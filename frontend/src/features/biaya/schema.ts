import { z } from "zod";
import { hariIni, parseAngka } from "@/lib/format";
import type { BiayaInput } from "@/types/contract";

export const biayaSchema = z.object({
  tanggal: z
    .string()
    .min(1, "Tanggal wajib diisi")
    .refine((s) => s <= hariIni(), "Tanggal tidak boleh setelah hari ini"),
  jenis_biaya: z.string().min(1, "Pilih jenis biaya"),
  jumlah: z
    .string()
    .refine((s) => s.trim() !== "", "Jumlah wajib diisi")
    .refine((s) => s.trim() === "" || Number.isFinite(parseAngka(s)), "Isi jumlah dengan angka, contoh 150.000")
    .refine((s) => !Number.isFinite(parseAngka(s)) || parseAngka(s) > 0, "Jumlah harus lebih dari 0"),
  keterangan: z.string().max(500, "Keterangan maksimal 500 huruf"),
});

export type BiayaValues = z.infer<typeof biayaSchema>;

export function keRequest(v: BiayaValues): BiayaInput {
  return {
    tanggal: v.tanggal,
    jenis_biaya: v.jenis_biaya,
    jumlah: Math.round(parseAngka(v.jumlah)),
    keterangan: v.keterangan.trim(),
  };
}
