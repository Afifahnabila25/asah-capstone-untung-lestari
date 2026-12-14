import { z } from "zod";
import { hariIni, parseAngka } from "@/lib/format";
import type { PenjualanInput } from "@/types/contract";

const angkaPositif = (nama: string, contoh: string) =>
  z
    .string()
    .refine((s) => s.trim() !== "", `${nama} wajib diisi`)
    .refine((s) => s.trim() === "" || Number.isFinite(parseAngka(s)), `Isi ${nama.toLowerCase()} dengan angka, contoh ${contoh}`)
    .refine((s) => !Number.isFinite(parseAngka(s)) || parseAngka(s) > 0, `${nama} harus lebih dari 0`);

export const penjualanSchema = z.object({
  tanggal: z
    .string()
    .min(1, "Tanggal wajib diisi")
    .refine((s) => s <= hariIni(), "Tanggal tidak boleh setelah hari ini"),
  pabrik_id: z.string().min(1, "Pilih pabrik"),
  berat_beras: angkaPositif("Berat", "500"),
  harga_per_kg: angkaPositif("Harga", "12.000"),
  catatan: z.string().max(500, "Catatan maksimal 500 huruf"),
});

export type PenjualanValues = z.infer<typeof penjualanSchema>;

export function keRequest(v: PenjualanValues): PenjualanInput {
  return {
    tanggal: v.tanggal,
    pabrik_id: Number(v.pabrik_id),
    berat_beras: parseAngka(v.berat_beras),
    harga_per_kg: parseAngka(v.harga_per_kg),
    catatan: v.catatan.trim(),
  };
}
