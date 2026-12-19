"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { RiwayatQuery, RiwayatTransaksi } from "@/types/contract";

const BATAS_API = 100;

/** Bentuk pagination belum ada di kontrak: terima array langsung, atau objek dengan `items`. */
function keDaftar(d: unknown): RiwayatTransaksi[] {
  if (Array.isArray(d)) return d;
  const items = (d as { items?: unknown } | null)?.items;
  return Array.isArray(items) ? items : [];
}

export function useRiwayat(filter: Omit<RiwayatQuery, "page" | "limit">, aktif = true) {
  return useQuery({
    queryKey: ["riwayat", filter],
    enabled: aktif,
    queryFn: async ({ signal }) => {
      // API belum mengirim total. Ambil semua hasil filter untuk menghitung halaman terakhir.
      const hasil: RiwayatTransaksi[] = [];
      for (let page = 1; ; page++) {
        signal.throwIfAborted();
        const bagian = keDaftar(await api<unknown>(endpoints.riwayat, {
          query: { ...filter, page, limit: BATAS_API },
        }));
        hasil.push(...bagian);
        if (bagian.length < BATAS_API) return hasil;
      }
    },
  });
}
