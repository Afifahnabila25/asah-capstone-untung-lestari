/**
 * Tipe dari API Contract v0.2. Nama field persis seperti kontrak (snake_case);
 * jangan diubah tanpa koordinasi dengan BE.
 */

// §11 Auth
export type User = { id: number; username: string };
export type LoginRequest = { username: string; password: string };
export type LoginResponse = { user: User; access_token: string; token_type: string };

// §12 Master
export type Pengepul = {
  id: number;
  nama: string;
  alamat: string;
  no_telepon: string;
  status: string; // contoh: "aktif"
};
export type PengepulInput = Pick<Pengepul, "nama" | "alamat" | "no_telepon">;

export type Pabrik = { id: number; nama: string; alamat: string; no_telepon: string };
export type PabrikInput = Pick<Pabrik, "nama" | "alamat" | "no_telepon">;

// §13 Pembelian
export type TipeNota = "tunggal" | "gabungan";

export type PembelianRingkas = {
  id: number;
  tanggal: string; // YYYY-MM-DD
  tipe_nota: TipeNota;
  total_berat_gabah: number;
  total_pembelian: number;
};

export type PembelianDetailPengepulInput = {
  pengepul_id: number;
  berat_gabah: number;
  harga_per_kg: number;
};

export type PembelianInput = {
  tanggal: string;
  tipe_nota: TipeNota;
  pengepul: PembelianDetailPengepulInput[];
  catatan: string;
};

export type PembelianLot = {
  id: number;
  pengepul_id: number;
  berat_gabah: number;
  harga_per_kg: number;
  total_harga: number;
};

export type PembelianDetail = PembelianRingkas & { lots: PembelianLot[]; catatan?: string };

// §21 Dashboard
export type Dashboard = {
  total_pembelian_gabah: number;
  total_hasil_beras: number;
  stok_beras: number;
  total_penjualan: number;
  jumlah_lot_aktif: number;
  jumlah_kloter_berlangsung: number;
};

// §14 Lot & §22.2 Riwayat lot
/** Status lot: enum final masih TBD (kontrak §6.2), jadi tetap string. */
export type RiwayatStatus = { status: string; tanggal: string };

export type Lot = {
  id: number;
  pembelian_id: number;
  pengepul_id: number;
  tanggal_masuk: string;
  berat_awal: number;
  berat_tersedia: number;
  status: string;
};

export type LotDetail = Lot & { riwayat: RiwayatStatus[] };

export type RiwayatLot = { lot_id: number; riwayat: RiwayatStatus[] };

// §15 Kloter pengeringan & §16 Kloter penggilingan (bentuk sama)
/** Status kloter: kontrak hanya memberi contoh "berlangsung"; "selesai" adalah asumsi FE. */
export type KloterRingkas = {
  id: number;
  tanggal_mulai: string;
  status: string;
  total_berat_gabah: number;
  jumlah_lot: number;
};

export type KloterLot = { lot_id: number; berat_digunakan: number };

/**
 * GET /kloter-pengeringan/{id} dan /kloter-penggilingan/{id}: kontrak belum memberi contoh response. Diasumsikan seperti
 * response POST §15.2 (dengan `lots`) ditambah jumlah_lot & catatan.
 */
export type KloterDetail = Omit<KloterRingkas, "jumlah_lot"> & {
  /** Response POST §15.2 tidak membawa jumlah_lot, jadi bisa kosong; pakai jumlahLot(). */
  jumlah_lot?: number;
  lots: KloterLot[];
  catatan?: string;
};

export type KloterInput = { tanggal_mulai: string; lots: KloterLot[]; catatan: string };

// §17 Hasil produksi
export type HasilProduksi = {
  id: number;
  kloter_penggilingan_id: number;
  tanggal_produksi: string;
  berat_beras: number;
  /** Tidak ada di contoh §17.2; dipakai bila BE mengirimkannya. */
  catatan?: string;
};

export type HasilProduksiInput = {
  kloter_penggilingan_id: number;
  tanggal_produksi: string;
  berat_beras: number;
  catatan: string;
};

export type HasilProduksiBaru = HasilProduksi & { stok_bertambah: number };

// §18 Persediaan
export type Stok = { produk: string; satuan: string; stok_tersedia: number };

export type MutasiStok = {
  id: number;
  jenis_mutasi: string; // "masuk" | "keluar" (kontrak hanya memberi contoh "masuk")
  sumber: string; // "hasil_produksi" | "penjualan" (yang kedua asumsi FE)
  referensi_id: number;
  jumlah: number;
  tanggal: string;
};

// §19 Penjualan
export type Penjualan = {
  id: number;
  tanggal: string;
  pabrik_id: number;
  berat_beras: number;
  harga_per_kg: number;
  total_penjualan: number;
};

export type PenjualanInput = {
  tanggal: string;
  pabrik_id: number;
  berat_beras: number;
  harga_per_kg: number;
  catatan: string;
};

/** GET /penjualan/{id} belum punya contoh; diasumsikan seperti baris daftar ditambah catatan. */
export type PenjualanDetail = Penjualan & { catatan?: string };

export type PenjualanBaru = PenjualanDetail & { stok_tersisa: number };

/** §20 Biaya operasional. Hubungan ke lot/kloter dan daftar jenis biaya final masih perlu konfirmasi (kontrak §20, isu 14). */
export type BiayaOperasional = {
  id: number;
  tanggal: string;
  /** String bebas: kontrak baru memberi contoh "pengeringan". */
  jenis_biaya: string;
  jumlah: number;
  keterangan?: string;
};

export type BiayaInput = {
  tanggal: string;
  jenis_biaya: string;
  jumlah: number;
  keterangan: string;
};

// §22.1 Riwayat transaksi
/**
 * Kontrak §22.1 hanya menyebut parameter (tanggal_mulai, tanggal_akhir, jenis_transaksi, page, limit),
 * belum ada contoh response maupun daftar jenis_transaksi. Bentuk di bawah ini ASUMSI FE: satu baris
 * per transaksi, `data` berupa array. Sesuaikan begitu BE memberi contoh.
 */
export type JenisTransaksi = "pembelian" | "pengeringan" | "penggilingan" | "hasil_produksi" | "penjualan" | "biaya";

export type RiwayatTransaksi = {
  jenis_transaksi: string;
  referensi_id: number;
  tanggal: string;
  /** Kalimat singkat dari BE, mis. "Nota tunggal · Pak Darto" atau nama pabrik. */
  keterangan: string;
  berat?: number | null; // kg
  nilai?: number | null; // Rp
};

export type RiwayatQuery = {
  tanggal_mulai?: string;
  tanggal_akhir?: string;
  jenis_transaksi?: string;
  page: number;
  limit: number;
};

// §6.6 & §31 Ubah/hapus transaksi
/**
 * Kontrak belum memberi contoh PUT/DELETE. Asumsi FE: body PUT sama dengan body POST
 * (input pengepul/pabrik/pembelian/kloter/hasil/penjualan), response PUT = bentuk detail,
 * DELETE membalas envelope sukses (data null) atau 204. Penolakan karena relasi/stok = 409.
 */

// §24–30 AI (lewat BE, §31)
/**
 * Bentuk diambil dari layanan AI yang sudah jalan (openapi + contoh response asli, Des 2026),
 * karena kontrak §26–28 masih placeholder. Asumsi FE: BE meneruskan body request apa adanya
 * ke layanan AI dan menaruh response-nya apa adanya di `data` envelope. Error 422 dari AI
 * ({detail, kesalahan:[{kolom, pesan}]}) diubah BE menjadi error.details [{field, message}].
 * Rendemen berupa pecahan (0.6816 = 68,16%).
 */
export type AiDasar = { data_basis: string; model_version?: string; peringatan?: string };
export type AiHealth = { status: string; model_version?: string; data_basis?: string };

/** GET /ai/pengepul: daftar pengepul yang dikenal model (nama dari data contoh, bukan master pengepul). */
export type AiPengepul = { pengepul: string; harga_tipikal: number; n_nota: number };
export type AiDaftarPengepul = AiDasar & { pengepul: AiPengepul[] };

export type AiPrediksiInput = { pengepul: string; harga_beli_kg: number };
export type AiPrediksi = AiDasar & {
  pengepul: string;
  harga_beli_kg: number;
  prediksi_rendemen: number;
  rentang_95: [number, number];
  catatan: string | null;
};

export type AiPenawaran = { pengepul: string; harga_beli_kg: number };
export type AiUrut = "biaya" | "rendemen";
export type AiPeringkatInput = { penawaran?: AiPenawaran[] | null; urut?: AiUrut; top_k?: number | null };
export type AiPeringkatBaris = {
  pengepul: string;
  harga_beli_kg: number;
  /** "tipikal" = harga biasanya, "input" = harga tawaran yang dikirim. */
  sumber_harga: string;
  prediksi_rendemen: number;
  /** Rupiah per kg padi pecah kulit (PK). */
  biaya_per_kg_pk: number;
  rentang_biaya: [number, number];
  rank: number;
  setara_terbaik: boolean;
};
export type AiPeringkat = AiDasar & {
  urut: AiUrut;
  ranking: AiPeringkatBaris[];
  selisih_bermakna: boolean;
  catatan: string | null;
  catatan_harga: string[];
  biaya_belum_termasuk?: string;
};

/** Request: { hasil: <response prediksi/peringkat> }. Selalu 200; sumber "template" = teks cadangan. */
export type AiPenjelasan = { penjelasan: string; sumber?: string; data_basis: string };
