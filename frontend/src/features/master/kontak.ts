import type { JenisKontak } from "./hooks";

export const LABEL_KONTAK: Record<JenisKontak, { satu: string; judul: string; kosong: string; contohNama: string }> = {
  pengepul: {
    satu: "pengepul",
    judul: "Pengepul",
    kosong: "Belum ada pengepul. Tambahkan dulu supaya bisa dipilih saat mencatat pembelian gabah.",
    contohNama: "Contoh: Pak Darto",
  },
  pabrik: {
    satu: "pabrik",
    judul: "Pabrik",
    kosong: "Belum ada pabrik. Tambahkan dulu supaya bisa dipilih saat mencatat penjualan beras.",
    contohNama: "Contoh: PT Beras Makmur",
  },
};

/** Nomor untuk tautan tel: (hanya angka dan +). */
export const nomorTel = (s: string) => s.replace(/[^\d+]/g, "");
