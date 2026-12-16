"use client";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { PembelianDetail, PembelianInput, PembelianRingkas } from "@/types/contract";

export function usePembelianList() {
  return useQuery({ queryKey: ["pembelian"], queryFn: () => api<PembelianRingkas[]>(endpoints.pembelian) });
}

export function usePembelian(id: string | number) {
  return useQuery({
    queryKey: ["pembelian", String(id)],
    queryFn: () => api<PembelianDetail>(endpoints.pembelianById(id)),
  });
}

function segarkan(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["pembelian"], exact: true });
  qc.invalidateQueries({ queryKey: ["dashboard"] });
  qc.invalidateQueries({ queryKey: ["lot"] });
  qc.invalidateQueries({ queryKey: ["riwayat"] });
}

export function useCreatePembelian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PembelianInput) => api<PembelianDetail>(endpoints.pembelian, { method: "POST", body }),
    onSuccess: (data) => {
      qc.setQueryData(["pembelian", String(data.id)], data);
      segarkan(qc);
    },
  });
}

export function useUbahPembelian(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PembelianInput) => api<PembelianDetail>(endpoints.pembelianById(id), { method: "PUT", body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pembelian", String(id)] });
      segarkan(qc);
    },
  });
}

export function useHapusPembelian(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<null>(endpoints.pembelianById(id), { method: "DELETE" }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["pembelian", String(id)] });
      segarkan(qc);
    },
  });
}
