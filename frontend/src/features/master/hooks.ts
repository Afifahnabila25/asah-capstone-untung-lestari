"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { Pabrik, PabrikInput, Pengepul, PengepulInput } from "@/types/contract";

export function usePengepulList() {
  return useQuery({ queryKey: ["pengepul"], queryFn: () => api<Pengepul[]>(endpoints.pengepul), staleTime: 5 * 60_000 });
}

/** Peta id → nama untuk menampilkan nama pengepul di daftar yang hanya membawa pengepul_id. */
export function usePengepulNama() {
  const q = usePengepulList();
  const map = new Map((q.data ?? []).map((p) => [p.id, p.nama]));
  return (id: number) => map.get(id) ?? `Pengepul #${id}`;
}

export function usePabrikList() {
  return useQuery({ queryKey: ["pabrik"], queryFn: () => api<Pabrik[]>(endpoints.pabrik), staleTime: 5 * 60_000 });
}

export function usePabrikNama() {
  const q = usePabrikList();
  const map = new Map((q.data ?? []).map((p) => [p.id, p.nama]));
  return (id: number) => map.get(id) ?? `Pabrik #${id}`;
}

/** Pengepul dan pabrik punya bentuk dan endpoint yang sejajar (§12), jadi hook-nya dibuat sekali. */
export type JenisKontak = "pengepul" | "pabrik";
type Kontak = Pengepul | Pabrik;

const URL_KONTAK = {
  pengepul: { list: endpoints.pengepul, byId: endpoints.pengepulById },
  pabrik: { list: endpoints.pabrik, byId: endpoints.pabrikById },
} as const;

export function useKontak(jenis: JenisKontak, id: string | number) {
  return useQuery({
    queryKey: [jenis, String(id)],
    queryFn: () => api<Kontak>(URL_KONTAK[jenis].byId(id)),
  });
}

/** POST bila tanpa id, PUT bila ada id. */
export function useSimpanKontak(jenis: JenisKontak) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: PengepulInput | PabrikInput }) =>
      id
        ? api<Kontak>(URL_KONTAK[jenis].byId(id), { method: "PUT", body })
        : api<Kontak>(URL_KONTAK[jenis].list, { method: "POST", body }),
    onSuccess: async (kontak) => {
      await qc.invalidateQueries({ queryKey: [jenis] });
      // Kontak baru harus tersedia saat formulir transaksi langsung memilih id-nya.
      const daftar = qc.getQueryData<Kontak[]>([jenis]);
      if (!daftar?.some((item) => item.id === kontak.id)) {
        qc.setQueryData<Kontak[]>([jenis], [...(daftar ?? []), kontak], { updatedAt: 0 });
      }
    },
  });
}

export function useHapusKontak(jenis: JenisKontak) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<null>(URL_KONTAK[jenis].byId(id), { method: "DELETE" }),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: [jenis, String(id)] });
      qc.invalidateQueries({ queryKey: [jenis], exact: true });
    },
  });
}
