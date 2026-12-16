"use client";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { Penjualan, PenjualanBaru, PenjualanDetail, PenjualanInput } from "@/types/contract";

export function usePenjualanList() {
  return useQuery({ queryKey: ["penjualan"], queryFn: () => api<Penjualan[]>(endpoints.penjualan) });
}

export function usePenjualan(id: string | number) {
  return useQuery({
    queryKey: ["penjualan", String(id)],
    queryFn: () => api<PenjualanDetail>(endpoints.penjualanById(id)),
  });
}

function segarkan(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["penjualan"] });
  qc.invalidateQueries({ queryKey: ["stok"] });
  qc.invalidateQueries({ queryKey: ["dashboard"] });
  qc.invalidateQueries({ queryKey: ["riwayat"] });
}

export function useCreatePenjualan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PenjualanInput) => api<PenjualanBaru>(endpoints.penjualan, { method: "POST", body }),
    onSuccess: () => segarkan(qc),
    // 409 berarti stok di layar sudah basi.
    onError: () => qc.invalidateQueries({ queryKey: ["stok"] }),
  });
}

export function useUbahPenjualan(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PenjualanInput) => api<PenjualanDetail>(endpoints.penjualanById(id), { method: "PUT", body }),
    onSuccess: () => segarkan(qc),
    onError: () => qc.invalidateQueries({ queryKey: ["stok"] }),
  });
}

export function useHapusPenjualan(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<null>(endpoints.penjualanById(id), { method: "DELETE" }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["penjualan", String(id)] });
      segarkan(qc);
    },
  });
}
