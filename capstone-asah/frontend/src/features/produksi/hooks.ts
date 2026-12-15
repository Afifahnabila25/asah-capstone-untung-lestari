"use client";
import { useMutation, useQueries, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type {
  HasilProduksi,
  HasilProduksiBaru,
  HasilProduksiInput,
  KloterDetail,
  KloterInput,
  KloterRingkas,
} from "@/types/contract";
import { JENIS, type Jenis } from "./jenis";

export function useKloterList(jenis: Jenis) {
  return useQuery({ queryKey: ["kloter", jenis], queryFn: () => api<KloterRingkas[]>(JENIS[jenis].list) });
}

export function useKloter(jenis: Jenis, id: string | number) {
  return useQuery({
    queryKey: ["kloter", jenis, String(id)],
    queryFn: () => api<KloterDetail>(JENIS[jenis].byId(id)),
  });
}

/** Detail beberapa kloter sekaligus (mis. kloter pengeringan yang siap digiling). */
export function useKloterDetails(jenis: Jenis, ids: number[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["kloter", jenis, String(id)],
      queryFn: () => api<KloterDetail>(JENIS[jenis].byId(id)),
    })),
    combine: (rs) => ({
      data: rs.map((r) => r.data).filter((d): d is KloterDetail => Boolean(d)),
      isPending: rs.some((r) => r.isPending),
      isError: rs.some((r) => r.isError),
      refetch: () => rs.forEach((r) => r.refetch()),
    }),
  });
}

/** Perubahan kloter menggeser berat & status lot, status kloter lain, dan ringkasan. */
function segarkanProduksi(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["kloter"] });
  qc.invalidateQueries({ queryKey: ["lot"] });
  qc.invalidateQueries({ queryKey: ["dashboard"] });
  qc.invalidateQueries({ queryKey: ["riwayat"] });
}

/** Response POST pengeringan dan penggilingan berbeda bentuk (§15.2/§16.2); FE hanya butuh id. */
type KloterTersimpan = { id: number } & Partial<KloterDetail>;

export function useCreateKloter(jenis: Jenis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: KloterInput) => api<KloterTersimpan>(JENIS[jenis].list, { method: "POST", body }),
    onSuccess: () => segarkanProduksi(qc),
  });
}

export function useUbahKloter(jenis: Jenis, id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: KloterInput) => api<KloterTersimpan>(JENIS[jenis].byId(id), { method: "PUT", body }),
    onSuccess: () => segarkanProduksi(qc),
  });
}

export function useHapusKloter(jenis: Jenis, id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<null>(JENIS[jenis].byId(id), { method: "DELETE" }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["kloter", jenis, String(id)] });
      segarkanProduksi(qc);
    },
  });
}

export function useHasilList() {
  return useQuery({ queryKey: ["hasil-produksi"], queryFn: () => api<HasilProduksi[]>(endpoints.hasilProduksi) });
}

function segarkanHasil(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["hasil-produksi"] });
  qc.invalidateQueries({ queryKey: ["stok"] });
  segarkanProduksi(qc);
}

export function useCreateHasil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: HasilProduksiInput) => api<HasilProduksiBaru>(endpoints.hasilProduksi, { method: "POST", body }),
    onSuccess: () => segarkanHasil(qc),
  });
}

export function useUbahHasil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: HasilProduksiInput }) =>
      api<HasilProduksi>(endpoints.hasilProduksiById(id), { method: "PUT", body }),
    onSuccess: () => segarkanHasil(qc),
  });
}

export function useHapusHasil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<null>(endpoints.hasilProduksiById(id), { method: "DELETE" }),
    onSuccess: () => segarkanHasil(qc),
    // 409 bisa berarti stok di layar sudah basi.
    onError: () => qc.invalidateQueries({ queryKey: ["stok"] }),
  });
}
