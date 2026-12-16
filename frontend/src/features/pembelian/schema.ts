import { z } from "zod";
import { hariIni, parseAngka } from "@/lib/format";
import type { PembelianInput } from "@/types/contract";

const angkaPositif = (nama: string, contoh: string) =>
  z
    .string()
    .refine((s) => s.trim() !== "", `${nama} wajib diisi`)
    .refine((s) => s.trim() === "" || Number.isFinite(parseAngka(s)), `Isi ${nama.toLowerCase()} dengan angka, contoh ${contoh}`)
    .refine((s) => !Number.isFinite(parseAngka(s)) || parseAngka(s) > 0, `${nama} harus lebih dari 0`);

export const barisSchema = z.object({
  pengepul_id: z.string().min(1, "Pilih pengepul"),
  berat_gabah: angkaPositif("Berat", "1.500"),
  harga_per_kg: angkaPositif("Harga", "7.000"),
});

export const pembelianSchema = z
  .object({
    tanggal: z
      .string()
      .min(1, "Tanggal wajib diisi")
      .refine((s) => s <= hariIni(), "Tanggal tidak boleh setelah hari ini"),
    tipe_nota: z.enum(["tunggal", "gabungan"]),
    pengepul: z.array(barisSchema).min(1, "Isi minimal satu pengepul"),
    catatan: z.string().max(500, "Catatan maksimal 500 huruf"),
  })
  .superRefine((v, ctx) => {
    if (v.tipe_nota === "gabungan" && v.pengepul.length < 2) {
      ctx.addIssue({ code: "custom", path: ["pengepul"], message: "Nota gabungan berisi minimal 2 pengepul" });
    }
    const seen = new Map<string, number>();
    v.pengepul.forEach((r, i) => {
      if (!r.pengepul_id) return;
      if (seen.has(r.pengepul_id)) {
        ctx.addIssue({
          code: "custom",
          path: ["pengepul", i, "pengepul_id"],
          message: `Pengepul ini sudah ada di baris ${seen.get(r.pengepul_id)! + 1}. Gabungkan beratnya di satu baris.`,
        });
      } else seen.set(r.pengepul_id, i);
    });
  });

export type PembelianValues = z.infer<typeof pembelianSchema>;

export const barisKosong = { pengepul_id: "", berat_gabah: "", harga_per_kg: "" };

export function keRequest(v: PembelianValues): PembelianInput {
  return {
    tanggal: v.tanggal,
    tipe_nota: v.tipe_nota,
    pengepul: v.pengepul.map((r) => ({
      pengepul_id: Number(r.pengepul_id),
      berat_gabah: parseAngka(r.berat_gabah),
      harga_per_kg: parseAngka(r.harga_per_kg),
    })),
    catatan: v.catatan.trim(),
  };
}
