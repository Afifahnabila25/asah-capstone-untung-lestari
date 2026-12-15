"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { RiwayatQuery, RiwayatTransaksi } from "@/types/contract";

export const BATAS_HALAMAN = 20;

/** Bentuk pagination belum ada di kontrak: terima array langsung, atau objek dengan `items`. */
function keDaftar(d: unknown): RiwayatTransaksi[] {
  if (Array.isArray(d)) return d;
  const items = (d as { items?: unknown } | null)?.items;
  return Array.isArray(items) ? items : [];
}

export function useRiwayat(filter: Omit<RiwayatQuery, "page" | "limit">) {
  return useInfiniteQuery({
    queryKey: ["riwayat", filter],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      keDaftar(await api<unknown>(endpoints.riwayat, { query: { ...filter, page: pageParam, limit: BATAS_HALAMAN } })),
    // Halaman yang tidak penuh berarti data sudah habis.
    getNextPageParam: (last, all) => (last.length < BATAS_HALAMAN ? undefined : all.length + 1),
    placeholderData: (prev) => prev,
  });
}
