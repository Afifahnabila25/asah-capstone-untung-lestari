/**
 * Jenis biaya. Kontrak §20 hanya memberi contoh "pengeringan" dan daftar final belum disepakati,
 * jadi nilainya tetap string. Jenis dari server yang tidak dikenal tetap ditampilkan apa adanya.
 */
export const JENIS_BIAYA = [
  { value: "pengeringan", label: "Pengeringan" },
  { value: "penggilingan", label: "Penggilingan" },
  { value: "upah_pekerja", label: "Upah pekerja" },
  { value: "listrik", label: "Listrik" },
  { value: "solar", label: "Solar / BBM" },
  { value: "lainnya", label: "Lainnya" },
] as const;

export function labelJenis(v: string): string {
  const j = JENIS_BIAYA.find((x) => x.value === v);
  if (j) return j.label;
  const t = v.replace(/_/g, " ").trim();
  return t ? t[0].toUpperCase() + t.slice(1) : "Tanpa jenis";
}
