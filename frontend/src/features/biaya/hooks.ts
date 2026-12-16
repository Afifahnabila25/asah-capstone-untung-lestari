"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { BiayaInput, BiayaOperasional } from "@/types/contract";

export function useBiayaList() {
  return useQuery({ queryKey: ["biaya"], queryFn: () => api<BiayaOperasional[]>(endpoints.biaya) });
}

export function useCreateBiaya() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BiayaInput) => api<BiayaOperasional>(endpoints.biaya, { method: "POST", body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["biaya"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
