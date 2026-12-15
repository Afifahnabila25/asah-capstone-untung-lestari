/** Semua path API di satu tempat (kontrak v0.2 §31). */
export const API_PREFIX = "/api/v1";

export const endpoints = {
  login: `${API_PREFIX}/auth/login`,
  logout: `${API_PREFIX}/auth/logout`,
  me: `${API_PREFIX}/auth/me`,
  pengepul: `${API_PREFIX}/pengepul`,
  pengepulById: (id: number | string) => `${API_PREFIX}/pengepul/${id}`,
  pabrik: `${API_PREFIX}/pabrik`,
  pabrikById: (id: number | string) => `${API_PREFIX}/pabrik/${id}`,
  pembelian: `${API_PREFIX}/pembelian`,
  pembelianById: (id: number | string) => `${API_PREFIX}/pembelian/${id}`,
  lot: `${API_PREFIX}/lot`,
  lotById: (id: number | string) => `${API_PREFIX}/lot/${id}`,
  riwayat: `${API_PREFIX}/riwayat`,
  riwayatLot: (id: number | string) => `${API_PREFIX}/riwayat/lot/${id}`,
  kloterPengeringan: `${API_PREFIX}/kloter-pengeringan`,
  kloterPengeringanById: (id: number | string) => `${API_PREFIX}/kloter-pengeringan/${id}`,
  kloterPenggilingan: `${API_PREFIX}/kloter-penggilingan`,
  kloterPenggilinganById: (id: number | string) => `${API_PREFIX}/kloter-penggilingan/${id}`,
  hasilProduksi: `${API_PREFIX}/hasil-produksi`,
  hasilProduksiById: (id: number | string) => `${API_PREFIX}/hasil-produksi/${id}`,
  stok: `${API_PREFIX}/stok`,
  stokMutasi: `${API_PREFIX}/stok/mutasi`,
  penjualan: `${API_PREFIX}/penjualan`,
  penjualanById: (id: number | string) => `${API_PREFIX}/penjualan/${id}`,
  biaya: `${API_PREFIX}/biaya-operasional`,
  dashboard: `${API_PREFIX}/dashboard`,
  // §23 Dokumen PDF (response file, bukan JSON)
  notaPembelian: (id: number | string) => `${API_PREFIX}/dokumen/pembelian/${id}/nota`,
  invoicePenjualan: (id: number | string) => `${API_PREFIX}/dokumen/penjualan/${id}/invoice`,
  suratJalan: (id: number | string) => `${API_PREFIX}/dokumen/penjualan/${id}/surat-jalan`,
  // §31 AI (lewat BE)
  aiHealth: `${API_PREFIX}/ai/health`,
  /** Belum ada di kontrak: BE perlu meneruskan GET /v1/pengepul layanan AI. */
  aiPengepul: `${API_PREFIX}/ai/pengepul`,
  aiPrediksi: `${API_PREFIX}/ai/prediksi-rendemen`,
  aiPeringkat: `${API_PREFIX}/ai/peringkat-pengepul`,
  aiPenjelasan: `${API_PREFIX}/ai/penjelasan`,
} as const;
