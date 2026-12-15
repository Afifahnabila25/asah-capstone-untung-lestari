"use client";
import { useQuery } from "@tanstack/react-query";
import { endOfMonth, startOfMonth, subDays, subMonths } from "date-fns";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { toTanggalApi } from "@/lib/format";
import type { Dashboard } from "@/types/contract";

export type Periode = "hari" | "minggu" | "bulan" | "bulan-lalu";

export const periodeOptions: { value: Periode; label: string }[] = [
  { value: "hari", label: "Hari ini" },
  { value: "minggu", label: "7 hari" },
  { value: "bulan", label: "Bulan ini" },
  { value: "bulan-lalu", label: "Bulan lalu" },
];

export function rentangPeriode(p: Periode, now = new Date()) {
  switch (p) {
    case "hari":
      return { mulai: now, akhir: now };
    case "minggu":
      return { mulai: subDays(now, 6), akhir: now };
    case "bulan":
      return { mulai: startOfMonth(now), akhir: now };
    case "bulan-lalu": {
      const m = subMonths(now, 1);
      return { mulai: startOfMonth(m), akhir: endOfMonth(m) };
    }
  }
}

/**
 * GET /dashboard. Kontrak v0.2 belum punya parameter periode; FE mengirim
 * tanggal_mulai/tanggal_akhir (konvensi yang sama dengan /riwayat) — perlu dikonfirmasi BE.
 */
export function useDashboard(periode: Periode) {
  const r = rentangPeriode(periode);
  const query = { tanggal_mulai: toTanggalApi(r.mulai), tanggal_akhir: toTanggalApi(r.akhir) };
  return useQuery({
    queryKey: ["dashboard", query],
    queryFn: () => api<Dashboard>(endpoints.dashboard, { query }),
    placeholderData: (prev) => prev,
  });
}
