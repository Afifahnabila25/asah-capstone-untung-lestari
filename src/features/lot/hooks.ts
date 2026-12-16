"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { Lot, LotDetail, RiwayatLot } from "@/types/contract";

export function useLotList() {
  return useQuery({ queryKey: ["lot"], queryFn: () => api<Lot[]>(endpoints.lot) });
}

export function useLot(id: string | number) {
  return useQuery({ queryKey: ["lot", String(id)], queryFn: () => api<LotDetail>(endpoints.lotById(id)) });
}

/** Timeline memakai GET /riwayat/lot/{id} (kontrak §22.2). */
export function useRiwayatLot(id: string | number) {
  return useQuery({ queryKey: ["lot", String(id), "riwayat"], queryFn: () => api<RiwayatLot>(endpoints.riwayatLot(id)) });
}
