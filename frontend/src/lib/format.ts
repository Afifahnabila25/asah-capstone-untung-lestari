import { format, parse } from "date-fns";
import { id as localeId } from "date-fns/locale";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const angka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
const jutaFmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

/** Rp 10.500.000 */
export function formatRupiah(n: number): string {
  // Intl memakai spasi tak-putus setelah "Rp"; biarkan agar tidak terpotong baris.
  return rupiah.format(n);
}

/** Rp 45 jt — hanya untuk ringkasan yang sempit; selalu sertakan nilai penuh di title/aria. */
export function formatRupiahRingkas(n: number): string {
  if (Math.abs(n) >= 1_000_000_000) return `Rp ${jutaFmt.format(n / 1_000_000_000)} M`;
  if (Math.abs(n) >= 1_000_000) return `Rp ${jutaFmt.format(n / 1_000_000)} jt`;
  return formatRupiah(n);
}

/** 1.500 kg / 1.250,5 kg */
export function formatKg(n: number): string {
  return `${angka.format(n)} kg`;
}

export function formatAngka(n: number): string {
  return angka.format(n);
}

/** Tanggal API (YYYY-MM-DD) diparse sebagai tanggal lokal agar tidak bergeser oleh UTC. */
export function parseTanggal(s: string): Date {
  return parse(s, "yyyy-MM-dd", new Date());
}

/** 7 Des 2026 */
export function formatTanggal(s: string): string {
  return format(parseTanggal(s), "d MMM yyyy", { locale: localeId });
}

/** Senin, 7 Desember 2026 */
export function formatTanggalPanjang(d: Date | string): string {
  const date = typeof d === "string" ? parseTanggal(d) : d;
  return format(date, "EEEE, d MMMM yyyy", { locale: localeId });
}

export function toTanggalApi(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function hariIni(): string {
  return toTanggalApi(new Date());
}

/**
 * Membaca angka gaya Indonesia dari input teks:
 * "1.500" → 1500, "1500,5" → 1500.5, "1,500.5" tidak didukung (dianggap 1.5005 → NaN-safe).
 * Mengembalikan NaN bila tidak bisa dibaca.
 */
export function parseAngka(raw: string | number | null | undefined): number {
  if (typeof raw === "number") return raw;
  if (raw == null) return NaN;
  const s = String(raw).trim().replace(/\s/g, "").replace(/^rp/i, "");
  if (s === "") return NaN;
  if (!/^[0-9.,]+$/.test(s)) return NaN;
  const normal = s.replace(/\./g, "").replace(",", ".");
  if ((normal.match(/\./g) ?? []).length > 1) return NaN;
  return Number(normal);
}

/** Format ulang isian angka saat field ditinggalkan: "1500" → "1.500". */
export function rapikanAngka(raw: string): string {
  const n = parseAngka(raw);
  return Number.isFinite(n) ? angka.format(n) : raw;
}
