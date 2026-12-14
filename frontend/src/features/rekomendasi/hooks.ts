"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { pesanError } from "@/lib/api/errors";
import type { AiHasil, AiHealth, AiPenjelasan } from "@/types/contract";

/**
 * Layanan AI berhenti sendiri setelah ~5 menit tanpa permintaan; permintaan pertama sesudahnya
 * memicu cold start 32–45 detik. BE menunggu AI sampai 90 detik, jadi FE menunggu sedikit lebih
 * lama agar yang tampil adalah pesan dari BE, bukan putus sambungan dari browser.
 */
export const AI_TIMEOUT_MS = 95_000;

/** Setelah selama ini menunggu, anggap layanan sedang cold start dan beri tahu pengguna. */
const AMBANG_LAMA_MS = 5_000;

/** true bila `aktif` sudah berlangsung lebih dari AMBANG_LAMA_MS. */
export function useMenungguLama(aktif: boolean) {
  const [lama, setLama] = useState(false);
  useEffect(() => {
    if (!aktif) return;
    const t = setTimeout(() => setLama(true), AMBANG_LAMA_MS);
    return () => {
      clearTimeout(t);
      setLama(false);
    };
  }, [aktif]);
  return aktif && lama;
}

/** Pesan ramah untuk kegagalan AI (kontrak §29). Kegagalan ini tidak memengaruhi pencatatan. */
export function pesanAi(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "TIMEOUT" || err.status === 504)
      return "Maaf, layanan rekomendasi sedang membutuhkan waktu lebih lama. Silakan coba kembali beberapa saat lagi.";
    if (err.status === 503) return "Layanan rekomendasi sedang tidak tersedia. Pencatatan tetap bisa dilakukan seperti biasa.";
  }
  return pesanError(err);
}

/**
 * Dicek setiap halaman Rekomendasi dibuka (staleTime 0): sekaligus membangunkan layanan AI
 * sebelum pengguna menekan tombol.
 */
export function useAiHealth() {
  return useQuery({
    queryKey: ["ai", "health"],
    queryFn: () => api<AiHealth>(endpoints.aiHealth, { timeoutMs: AI_TIMEOUT_MS }),
    retry: false,
    staleTime: 0,
  });
}

export function usePeringkatPengepul() {
  return useMutation({
    mutationFn: () => api<AiHasil>(endpoints.aiPeringkat, { method: "POST", body: { input: {} }, timeoutMs: AI_TIMEOUT_MS }),
  });
}

export function usePrediksiRendemen() {
  return useMutation({
    mutationFn: () => api<AiHasil>(endpoints.aiPrediksi, { method: "POST", body: { input: {} }, timeoutMs: AI_TIMEOUT_MS }),
  });
}

/** BE tetap membalas 200 dengan teks fallback bila Gen AI gagal (§28). */
export function usePenjelasan() {
  return useMutation({
    mutationFn: (hasil: unknown) =>
      api<AiPenjelasan>(endpoints.aiPenjelasan, { method: "POST", body: { input: hasil }, timeoutMs: AI_TIMEOUT_MS }),
  });
}
