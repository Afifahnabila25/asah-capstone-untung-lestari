import { endpoints } from "@/lib/api/endpoints";
import { normalStatus } from "@/features/lot/status";

export type Jenis = "pengeringan" | "penggilingan";

/** Semua perbedaan dua jenis kloter di satu tempat; bentuk data dan halaman sama. */
export const JENIS = {
  pengeringan: {
    label: "Pengeringan",
    kode: "KR",
    list: endpoints.kloterPengeringan,
    byId: endpoints.kloterPengeringanById,
    mulai: "Mulai Pengeringan",
    berlangsung: "Sedang dikeringkan",
    selesai: "Sudah digiling",
  },
  penggilingan: {
    label: "Penggilingan",
    kode: "GL",
    list: endpoints.kloterPenggilingan,
    byId: endpoints.kloterPenggilinganById,
    mulai: "Mulai Penggilingan",
    berlangsung: "Menunggu hasil",
    selesai: "Hasil tercatat",
  },
} as const;

export const isJenis = (s: string | null | undefined): s is Jenis => s === "pengeringan" || s === "penggilingan";

/** KR-0006 / GL-0003: format tampilan dari id kontrak, seperti kode lot. */
export function kodeKloter(jenis: Jenis, id: number) {
  return `${JENIS[jenis].kode}-${String(id).padStart(4, "0")}`;
}

export const berlangsung = (status: string) => normalStatus(status) === "berlangsung";

/** Label status yang dibaca pekerja; status di luar dua yang dikenal tampil apa adanya. */
export function labelStatus(jenis: Jenis, status: string) {
  const s = normalStatus(status);
  if (s === "berlangsung") return JENIS[jenis].berlangsung;
  if (s === "selesai") return JENIS[jenis].selesai;
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Tanpa status";
}

/**
 * PERKIRAAN rendemen (beras ÷ gabah giling, persen), hanya untuk tampilan.
 * Basis rendemen final masih TBD (kontrak §34 no. 3) dan perhitungan resmi milik BE (§4.3):
 * ganti dengan nilai dari BE begitu tersedia. Selalu tampilkan dengan label "Perkiraan".
 */
export function rendemen(beras: number, gabah: number) {
  return gabah > 0 ? (beras / gabah) * 100 : NaN;
}

/** Jumlah lot dalam kloter; response POST/detail tidak selalu membawa jumlah_lot. */
export function jumlahLot(k: { jumlah_lot?: number; lots?: unknown[] }) {
  return k.jumlah_lot ?? k.lots?.length ?? 0;
}
