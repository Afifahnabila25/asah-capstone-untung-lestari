"use client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { pesanError } from "@/lib/api/errors";
import type { AiHasil, AiHealth, AiPenjelasan } from "@/types/contract";

/** Pesan ramah untuk kegagalan AI (kontrak §29). Kegagalan ini tidak memengaruhi pencatatan. */
export function pesanAi(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "TIMEOUT" || err.status === 504)
      return "Maaf, layanan rekomendasi sedang membutuhkan waktu lebih lama. Silakan coba kembali beberapa saat lagi.";
    if (err.status === 503) return "Layanan rekomendasi sedang tidak tersedia. Pencatatan tetap bisa dilakukan seperti biasa.";
  }
  return pesanError(err);
}

export function useAiHealth() {
  return useQuery({
    queryKey: ["ai", "health"],
    queryFn: () => api<AiHealth>(endpoints.aiHealth, { timeoutMs: 8000 }),
    retry: false,
    staleTime: 60_000,
  });
}

/** Timeout §26: 10 detik untuk prediksi. Peringkat masih TBD (§34 no. 11), sementara 15 detik. */
export function usePeringkatPengepul() {
  return useMutation({
    mutationFn: () => api<AiHasil>(endpoints.aiPeringkat, { method: "POST", body: { input: {} }, timeoutMs: 15000 }),
  });
}

export function usePrediksiRendemen() {
  return useMutation({
    mutationFn: () => api<AiHasil>(endpoints.aiPrediksi, { method: "POST", body: { input: {} }, timeoutMs: 10000 }),
  });
}

/** Timeout §28: 15 detik. BE tetap membalas 200 dengan teks fallback bila Gen AI gagal. */
export function usePenjelasan() {
  return useMutation({
    mutationFn: (hasil: unknown) =>
      api<AiPenjelasan>(endpoints.aiPenjelasan, { method: "POST", body: { input: hasil }, timeoutMs: 15000 }),
  });
}
