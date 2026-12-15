/**
 * Status lot di satu tempat. Enum final masih TBD di kontrak (§6.2) dan contoh
 * kontrak memakai huruf besar maupun kecil, jadi semua dinormalkan dulu.
 */
/** Oranye (warn) sengaja tidak dipakai: hanya untuk peringatan sungguhan. */
export type Nada = "neutral" | "brand";

export const TAHAP = [
  { key: "diterima", label: "Diterima", nada: "neutral", keterangan: "Gabah masuk dari pengepul" },
  { key: "pengeringan", label: "Pengeringan", nada: "brand", keterangan: "Sedang dikeringkan" },
  { key: "penggilingan", label: "Penggilingan", nada: "brand", keterangan: "Sedang digiling" },
  { key: "selesai", label: "Selesai", nada: "neutral", keterangan: "Sudah jadi beras" },
] as const satisfies ReadonlyArray<{ key: string; label: string; nada: Nada; keterangan: string }>;

export type StatusKey = (typeof TAHAP)[number]["key"];

export function normalStatus(s: string | null | undefined): string {
  return (s ?? "").trim().toLowerCase();
}

/** Info tampilan untuk status apa pun; status di luar 4 tahap tetap ditampilkan apa adanya. */
export function infoStatus(s: string) {
  const k = normalStatus(s);
  const t = TAHAP.find((x) => x.key === k);
  if (t) return { key: t.key as string, label: t.label as string, nada: t.nada as Nada, dikenal: true };
  const label = k ? k.charAt(0).toUpperCase() + k.slice(1) : "Tanpa status";
  return { key: k, label, nada: "neutral" as Nada, dikenal: false };
}

export const sudahSelesai = (s: string) => normalStatus(s) === "selesai";

/** L-0012: kode lot yang mudah diucapkan, hanya format tampilan dari id kontrak. */
export function kodeLot(id: number) {
  return `L-${String(id).padStart(4, "0")}`;
}
