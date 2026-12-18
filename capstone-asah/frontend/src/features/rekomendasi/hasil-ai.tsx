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

/** Semua hasil AI selalu menampilkan badge DATA SIMULASI, tanpa membaca data_basis untuk label. */
export function BingkaiAi({ dasar, children }: { dasar: AiDasar; children: ReactNode }) {
  // Badge sudah menyampaikan status simulasi; jangan tampilkan nilai internal data_basis.
  const peringatan = dasar.peringatan?.replace(/^DATA SIMULASI:\s*/i, "");
  return (
    <div className="rounded-card border border-dashed border-sim/40 bg-sim-tint/40 p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <SimulationBadge />
      </div>
      {peringatan && <p className="mt-2 text-sm text-ink-2">{peringatan}</p>}
      <div className="mt-3">{children}</div>
      {dasar.model_version && <p className="mt-3 text-xs text-ink-3">Model: {dasar.model_version}</p>}
    </div>
  );
}
