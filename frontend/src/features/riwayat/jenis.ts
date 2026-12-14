import { Factory, PackageCheck, Receipt, Truck, Wheat, Wind, type LucideIcon } from "lucide-react";
import type { JenisTransaksi } from "@/types/contract";

type Info = { label: string; icon: LucideIcon; href?: (id: number) => string };

/**
 * Nilai jenis_transaksi masih asumsi FE (kontrak §22.1 belum memberi daftarnya).
 * Jenis yang tidak dikenal tetap tampil dengan label dari nilainya.
 */
export const JENIS_TRANSAKSI: Record<JenisTransaksi, Info> = {
  pembelian: { label: "Beli gabah", icon: Wheat, href: (id) => `/pembelian/${id}` },
  pengeringan: { label: "Pengeringan", icon: Wind, href: (id) => `/produksi/pengeringan/${id}` },
  penggilingan: { label: "Penggilingan", icon: Factory, href: (id) => `/produksi/penggilingan/${id}` },
  hasil_produksi: { label: "Hasil giling", icon: PackageCheck },
  penjualan: { label: "Jual beras", icon: Truck, href: (id) => `/penjualan/${id}` },
  biaya: { label: "Biaya", icon: Receipt },
};

export const FILTER_JENIS: { value: "" | JenisTransaksi; label: string }[] = [
  { value: "", label: "Semua" },
  { value: "pembelian", label: "Pembelian" },
  { value: "pengeringan", label: "Pengeringan" },
  { value: "penggilingan", label: "Penggilingan" },
  { value: "hasil_produksi", label: "Hasil giling" },
  { value: "penjualan", label: "Penjualan" },
  { value: "biaya", label: "Biaya" },
];

export function infoJenis(v: string): Info {
  const j = JENIS_TRANSAKSI[v as JenisTransaksi];
  if (j) return j;
  const t = v.replace(/_/g, " ").trim();
  return { label: t ? t[0].toUpperCase() + t.slice(1) : "Transaksi", icon: Receipt };
}
