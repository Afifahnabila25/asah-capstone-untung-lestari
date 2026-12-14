/**
 * Basis data tiruan di memori untuk mode contoh. Seed mengikuti bentuk JSON
 * kontrak v0.2 dan aturan bisnis sederhana (pembelian → lot → kloter → hasil).
 * SEMUA DATA DI SINI ADALAH DATA CONTOH, bukan data usaha sebenarnya.
 */
import type { BiayaOperasional, HasilProduksi, KloterDetail, LotDetail, Pabrik, Pengepul, PembelianDetail, PenjualanDetail } from "@/types/contract";

const pengepul: Pengepul[] = [
  { id: 1, nama: "Darmo", alamat: "Tumpang, Malang", no_telepon: "081234567801", status: "aktif" },
  { id: 2, nama: "Sutrisno", alamat: "Poncokusumo, Malang", no_telepon: "081234567802", status: "aktif" },
  { id: 3, nama: "Bu Wati", alamat: "Jabung, Malang", no_telepon: "081234567803", status: "aktif" },
  { id: 4, nama: "Slamet", alamat: "Pakis, Malang", no_telepon: "081234567804", status: "aktif" },
  { id: 5, nama: "Haji Rofiq", alamat: "Tajinan, Malang", no_telepon: "081234567805", status: "aktif" },
];

const pabrik: Pabrik[] = [
  { id: 1, nama: "PT Sumber Beras Jaya", alamat: "Kepanjen, Malang", no_telepon: "0341391001" },
  { id: 2, nama: "CV Padi Mas", alamat: "Lawang, Malang", no_telepon: "0341426002" },
];

let lotSeq = 1;
function nota(
  id: number,
  tanggal: string,
  rows: Array<[pengepulId: number, berat: number, harga: number]>,
  catatan = "",
): PembelianDetail {
  const lots = rows.map(([pengepul_id, berat_gabah, harga_per_kg]) => ({
    id: lotSeq++,
    pengepul_id,
    berat_gabah,
    harga_per_kg,
    total_harga: berat_gabah * harga_per_kg,
  }));
  return {
    id,
    tanggal,
    tipe_nota: rows.length > 1 ? "gabungan" : "tunggal",
    total_berat_gabah: lots.reduce((s, l) => s + l.berat_gabah, 0),
    total_pembelian: lots.reduce((s, l) => s + l.total_harga, 0),
    lots,
    catatan,
  };
}

const pembelian: PembelianDetail[] = [
  nota(1, "2026-11-04", [[1, 1800, 6800]]),
  nota(2, "2026-11-09", [[2, 1200, 6900], [3, 950, 6900]], "Diantar satu truk"),
  nota(3, "2026-11-15", [[4, 2100, 6750]]),
  nota(4, "2026-11-22", [[5, 1600, 7000]]),
  nota(5, "2026-11-28", [[1, 1400, 7050], [2, 1100, 7050], [3, 700, 7000]], "Nota gabungan dari Pak Darmo"),
  nota(6, "2026-12-01", [[3, 1300, 7100]]),
  nota(7, "2026-12-03", [[4, 1750, 7000], [5, 900, 7000]]),
  nota(8, "2026-12-05", [[2, 2000, 7150]]),
  nota(9, "2026-12-07", [[1, 1500, 7000]], "Pembelian gabah"),
];

/**
 * Kloter contoh, selaras dengan lot di atas: nota 1–4 sudah jadi beras, nota 5 sedang
 * digiling (menunggu hasil), nota 6–7 sedang dikeringkan, nota 8–9 baru diterima.
 * Berat giling < berat kering karena gabah menyusut setelah dikeringkan.
 */
const kloterPengeringan: KloterDetail[] = [
  kloter(1, "2026-11-05", "selesai", [[1, 1800]]),
  kloter(2, "2026-11-10", "selesai", [[2, 1200], [3, 950]]),
  kloter(3, "2026-11-16", "selesai", [[4, 2100]]),
  kloter(4, "2026-11-23", "selesai", [[5, 1600]]),
  kloter(5, "2026-11-29", "selesai", [[6, 1400], [7, 1100], [8, 700]]),
  kloter(6, "2026-12-02", "berlangsung", [[9, 780]], "Oven 1"),
  kloter(7, "2026-12-04", "berlangsung", [[10, 1050], [11, 900]]),
];

const kloterPenggilingan: KloterDetail[] = [
  kloter(1, "2026-11-11", "selesai", [[1, 1680], [2, 1120], [3, 880]]),
  kloter(2, "2026-11-25", "selesai", [[4, 1950], [5, 1490]]),
  kloter(3, "2026-12-06", "berlangsung", [[6, 1300], [7, 1020], [8, 650]]),
];

const hasil: HasilProduksi[] = [
  { id: 1, kloter_penggilingan_id: 1, tanggal_produksi: "2026-11-12", berat_beras: 2290 },
  { id: 2, kloter_penggilingan_id: 2, tanggal_produksi: "2026-11-26", berat_beras: 2130 },
];

const penjualan: PenjualanDetail[] = [
  { id: 1, tanggal: "2026-11-18", pabrik_id: 1, berat_beras: 1500, harga_per_kg: 12000, total_penjualan: 18_000_000 },
  { id: 2, tanggal: "2026-11-29", pabrik_id: 2, berat_beras: 2000, harga_per_kg: 12100, total_penjualan: 24_200_000 },
  { id: 3, tanggal: "2026-12-06", pabrik_id: 1, berat_beras: 300, harga_per_kg: 12000, total_penjualan: 3_600_000 },
];

const biaya: BiayaOperasional[] = [
  { id: 1, tanggal: "2026-11-10", jenis_biaya: "pengeringan", jumlah: 100_000, keterangan: "bahan bakar oven kloter 1" },
  { id: 2, tanggal: "2026-11-12", jenis_biaya: "upah_pekerja", jumlah: 450_000, keterangan: "3 orang bongkar muat" },
  { id: 3, tanggal: "2026-11-30", jenis_biaya: "listrik", jumlah: 1_250_000, keterangan: "" },
  { id: 4, tanggal: "2026-12-05", jenis_biaya: "solar", jumlah: 680_000, keterangan: "50 liter" },
];

function kloter(
  id: number,
  tanggal_mulai: string,
  status: string,
  rows: Array<[lotId: number, berat: number]>,
  catatan = "",
): KloterDetail {
  const lots = rows.map(([lot_id, berat_digunakan]) => ({ lot_id, berat_digunakan }));
  return {
    id,
    tanggal_mulai,
    status,
    total_berat_gabah: lots.reduce((s, l) => s + l.berat_digunakan, 0),
    jumlah_lot: lots.length,
    lots,
    catatan,
  };
}

/** Menggeser tanggal YYYY-MM-DD sebanyak n hari (tanpa efek zona waktu). */
export function geserTanggal(s: string, n: number) {
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Lot contoh: status & riwayat diturunkan dari kloter dan hasil di atas. */
function lotDari(p: PembelianDetail): LotDetail[] {
  return p.lots.map((l) => {
    const kering = kloterPengeringan.filter((k) => k.lots.some((x) => x.lot_id === l.id));
    const giling = kloterPenggilingan.filter((k) => k.lots.some((x) => x.lot_id === l.id));
    const dipakai = kering.reduce((s, k) => s + k.lots.filter((x) => x.lot_id === l.id).reduce((a, x) => a + x.berat_digunakan, 0), 0);
    const tersedia = l.berat_gabah - dipakai;
    const riwayat = [{ status: "diterima", tanggal: p.tanggal }];
    if (kering[0]) riwayat.push({ status: "pengeringan", tanggal: kering[0].tanggal_mulai });
    if (giling[0]) riwayat.push({ status: "penggilingan", tanggal: giling[0].tanggal_mulai });
    const h = giling[0] && hasil.find((x) => x.kloter_penggilingan_id === giling[0].id);
    if (h && tersedia === 0) riwayat.push({ status: "selesai", tanggal: h.tanggal_produksi });
    return {
      id: l.id,
      pembelian_id: p.id,
      pengepul_id: l.pengepul_id,
      tanggal_masuk: p.tanggal,
      berat_awal: l.berat_gabah,
      berat_tersedia: tersedia,
      status: riwayat[riwayat.length - 1].status,
      riwayat,
    };
  });
}

const lot: LotDetail[] = pembelian.flatMap(lotDari);

export const db = {
  pengepul,
  pabrik,
  pembelian,
  hasil,
  penjualan,
  biaya,
  lot,
  kloterPengeringan,
  kloterPenggilingan,
  lotIdBerikut: () => lotSeq++,
};

export function dalamRentang(tanggal: string, mulai?: string | null, akhir?: string | null) {
  if (mulai && tanggal < mulai) return false;
  if (akhir && tanggal > akhir) return false;
  return true;
}

/** Stok = seluruh hasil produksi dikurangi seluruh penjualan. */
export function stokBeras() {
  return hasil.reduce((s, h) => s + h.berat_beras, 0) - penjualan.reduce((s, j) => s + j.berat_beras, 0);
}
