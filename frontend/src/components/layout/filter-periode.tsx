"use client";
import { useState, type ReactNode } from "react";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { periodeOptions, rentangPeriode, type Periode } from "@/features/dashboard/hooks";
import { hariIni, toTanggalApi } from "@/lib/format";

type PilihanPeriode = Periode | "semua" | "custom";
const OPSI_PERIODE: { value: PilihanPeriode; label: string }[] = [
  ...periodeOptions,
  { value: "semua", label: "Semua" },
  { value: "custom", label: "Custom" },
];

export function useFilterPeriode(onChange: () => void) {
  const [periode, setPeriode] = useState<PilihanPeriode>("semua");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const hariIniApi = hariIni();
  const custom = periode === "custom";
  const belumLengkap = custom && (!dari || !sampai);
  const terbalik = custom && !!sampai && dari > sampai;
  const dariMendatang = custom && dari > hariIniApi;
  const sampaiMendatang = custom && sampai > hariIniApi;
  const siap = !belumLengkap && !terbalik && !dariMendatang && !sampaiMendatang;
  const rentang = periode === "semua" || custom ? null : rentangPeriode(periode);
  const awal = rentang ? toTanggalApi(rentang.mulai) : dari;
  const akhir = rentang ? toTanggalApi(rentang.akhir) : sampai;

  return {
    periode, dari, sampai, hariIniApi, belumLengkap, terbalik, dariMendatang, sampaiMendatang, siap,
    cocok: (tanggal: string) => siap && (periode === "semua" || (tanggal >= awal && tanggal <= akhir)),
    gantiPeriode(pilihan: PilihanPeriode) {
      if (pilihan === periode) return;
      setPeriode(pilihan);
      onChange();
    },
    gantiDari(tanggal: string) {
      setDari(tanggal);
      onChange();
    },
    gantiSampai(tanggal: string) {
      setSampai(tanggal);
      onChange();
    },
  };
}

export function FilterPeriode({ label, filter, children }: {
  label: string;
  filter: ReturnType<typeof useFilterPeriode>;
  children: ReactNode;
}) {
  const { periode, gantiPeriode, dari, sampai, hariIniApi, dariMendatang, sampaiMendatang, terbalik, gantiDari, gantiSampai } = filter;
  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="rounded-card bg-brand">
        <Segmented
          label={label}
          tone="onBrand"
          value={periode}
          onChange={gantiPeriode}
          options={OPSI_PERIODE}
          className="[grid-template-columns:repeat(3,minmax(0,1fr))]! sm:[grid-template-columns:repeat(6,minmax(0,1fr))]! [&_button]:whitespace-normal!"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {periode === "custom" && (
          <div className="grid min-w-0 gap-3 min-[360px]:grid-cols-2 sm:max-w-lg sm:flex-1">
            <Field label="Dari tanggal" className="min-w-0" error={dariMendatang ? "Tanggal tidak boleh di masa depan." : undefined}>
              {({ id, describedBy, invalid }) => (
                <Input id={id} type="date" className="min-w-0" max={hariIniApi} value={dari} aria-describedby={describedBy} aria-invalid={invalid}
                  onChange={(e) => gantiDari(e.target.value)}
                />
              )}
            </Field>
            <Field
              label="Sampai tanggal"
              className="min-w-0"
              error={sampaiMendatang ? "Tanggal tidak boleh di masa depan." : terbalik ? "Pilih tanggal yang sama atau setelah tanggal mulai." : undefined}
            >
              {({ id, describedBy, invalid }) => (
                <Input id={id} type="date" className="min-w-0" min={dari || undefined} max={hariIniApi} value={sampai} aria-describedby={describedBy} aria-invalid={invalid}
                  onChange={(e) => gantiSampai(e.target.value)}
                />
              )}
            </Field>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
