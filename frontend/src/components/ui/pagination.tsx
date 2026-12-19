"use client";
import { useId } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "./button";
import { Select } from "./field";

const UKURAN_HALAMAN = [5, 10, 15];

export function UkuranHalaman({ value, onChange }: {
  value: number;
  onChange: (ukuran: number) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-2 text-sm font-semibold text-ink sm:ml-auto sm:shrink-0 sm:flex-col sm:items-end sm:gap-1.5">
      <label htmlFor={id}>Data per halaman</label>
      <div className="w-20">
        <Select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))}>
          {UKURAN_HALAMAN.map((ukuran) => <option key={ukuran} value={ukuran}>{ukuran}</option>)}
        </Select>
      </div>
    </div>
  );
}

export function NavigasiHalaman({ label, halaman, jumlahHalaman, pindah }: {
  label: string;
  halaman: number;
  jumlahHalaman: number;
  pindah: (tujuan: number) => void;
}) {
  const awalNomor = Math.max(1, Math.min(halaman - 1, jumlahHalaman - 2));
  const nomor = Array.from({ length: Math.min(3, jumlahHalaman) }, (_, i) => awalNomor + i);
  const akhirNomor = awalNomor + nomor.length - 1;
  const navigasi = [
    { Icon: ChevronsLeft, label: "Halaman pertama", tujuan: 1, nonaktif: halaman === 1 },
    { Icon: ChevronLeft, label: "Halaman sebelumnya", tujuan: halaman - 1, nonaktif: halaman === 1 },
    { Icon: ChevronRight, label: "Halaman berikutnya", tujuan: halaman + 1, nonaktif: halaman === jumlahHalaman },
    { Icon: ChevronsRight, label: "Halaman terakhir", tujuan: jumlahHalaman, nonaktif: halaman === jumlahHalaman },
  ].map(({ Icon, label, tujuan, nonaktif }) => (
    <Button
      key={label}
      variant="secondary"
      className="w-11 px-0!"
      aria-label={label}
      title={label}
      disabled={nonaktif}
      onClick={() => pindah(tujuan)}
    >
      <Icon className="size-5" aria-hidden />
    </Button>
  ));

  return (
    <nav aria-label={label} className="min-w-0 border-t border-line pt-4">
      <p role="status" className="num mb-2 text-center text-sm text-ink-2">Halaman {halaman} dari {jumlahHalaman}</p>
      <div className="-mx-4 overflow-x-auto px-4 py-1 lg:mx-0">
        <div className="mx-auto flex w-max items-center gap-1">
          {navigasi.slice(0, 2)}
          {awalNomor > 1 && (
            <ElipsisHalaman awal={1} akhir={awalNomor - 1} label="Lihat halaman sebelumnya" pindah={pindah} />
          )}
          {nomor.map((n) => (
            <Button
              key={n}
              variant={n === halaman ? "primary" : "secondary"}
              className="num min-w-11 px-2!"
              aria-label={`Halaman ${n}`}
              aria-current={n === halaman ? "page" : undefined}
              onClick={() => pindah(n)}
            >
              {n}
            </Button>
          ))}
          {akhirNomor < jumlahHalaman && (
            <ElipsisHalaman awal={akhirNomor + 1} akhir={jumlahHalaman} label="Lihat halaman berikutnya" pindah={pindah} />
          )}
          {navigasi.slice(2)}
        </div>
      </div>
    </nav>
  );
}

function ElipsisHalaman({ awal, akhir, label, pindah }: {
  awal: number;
  akhir: number;
  label: string;
  pindah: (tujuan: number) => void;
}) {
  return (
    <div className="relative grid h-12 w-11 place-items-center rounded-control border border-line-strong bg-surface text-ink focus-within:ring-2 focus-within:ring-brand">
      <span aria-hidden="true">…</span>
      <select
        aria-label={label}
        title={label}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        value=""
        onChange={(e) => pindah(Number(e.target.value))}
      >
        <option value="" disabled>{label}</option>
        {Array.from({ length: akhir - awal + 1 }, (_, i) => awal + i).map((n) => (
          <option key={n} value={n}>Halaman {n}</option>
        ))}
      </select>
    </div>
  );
}
