"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { MutasiStok, Stok } from "@/types/contract";

export function useStok() {
  return useQuery({ queryKey: ["stok"], queryFn: () => api<Stok>(endpoints.stok) });
}

export function useMutasiStok() {
  return useQuery({ queryKey: ["stok", "mutasi"], queryFn: () => api<MutasiStok[]>(endpoints.stokMutasi) });
}
