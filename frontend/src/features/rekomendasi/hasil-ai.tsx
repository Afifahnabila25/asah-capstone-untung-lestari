import type { ReactNode } from "react";
import { SimulationBadge } from "@/components/ui/badge";
import type { AiDasar } from "@/types/contract";

const persenFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Rendemen dari AI berupa pecahan: 0.6816 → "68,2%". */
export function formatRendemen(r: number): string {
  return `${persenFmt.format(r * 100)}%`;
}

export function labelSumberHarga(s: string): string {
  return s === "input" ? "harga tawaran" : s === "tipikal" ? "harga biasanya" : s;
}

/**
 * Bingkai setiap hasil AI. Label DATA SIMULASI, basis data, dan peringatan dari layanan
 * selalu tampil dan tidak bisa disembunyikan (§30).
 */
export function BingkaiAi({ dasar, children }: { dasar: AiDasar; children: ReactNode }) {
  // Peringatan dari AI diawali "DATA SIMULASI:"; label itu sudah tampil sebagai badge.
  const peringatan = dasar.peringatan?.replace(/^DATA SIMULASI:\s*/i, "");
  return (
    <div className="rounded-card border border-dashed border-sim/40 bg-sim-tint/40 p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <SimulationBadge />
        <span className="text-sm text-ink-2">Basis data: {dasar.data_basis}</span>
      </div>
      {peringatan && <p className="mt-2 text-sm text-ink-2">{peringatan}</p>}
      <div className="mt-3">{children}</div>
      {dasar.model_version && <p className="mt-3 text-xs text-ink-3">Model: {dasar.model_version}</p>}
    </div>
  );
}
