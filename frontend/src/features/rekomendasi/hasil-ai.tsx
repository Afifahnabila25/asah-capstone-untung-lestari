import { SimulationBadge } from "@/components/ui/badge";
import { formatAngka } from "@/lib/format";

/**
 * Penampil hasil AI yang tidak bergantung pada nama field (masih TBD, kontrak §26–28).
 * Label DATA SIMULASI dan data_basis selalu tampil dan tidak bisa disembunyikan (§30).
 */
export function HasilAi({ dataBasis, result, children }: { dataBasis?: string; result?: unknown; children?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-sim/40 bg-sim-tint/40 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <SimulationBadge />
        {dataBasis && <span className="text-sm text-ink-2">Basis data: {dataBasis}</span>}
      </div>
      {result !== undefined && <div className="mt-3">{<Nilai v={result} />}</div>}
      {children}
    </div>
  );
}

/** Kunci berakhiran _persen/_pct/_percent: label tanpa kata "persen", nilai diberi "%". */
const PERSEN = /_(persen|pct|percent)$/i;

const label = (k: string) => {
  const t = k.replace(PERSEN, "").replace(/_/g, " ").trim();
  return t ? t[0].toUpperCase() + t.slice(1) : k;
};
const KUNCI_NAMA = ["nama", "nama_pengepul", "pengepul", "label", "judul"];

function teks(v: unknown, kunci = ""): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "number") return PERSEN.test(kunci) ? `${formatAngka(v)}%` : formatAngka(v);
  if (typeof v === "boolean") return v ? "Ya" : "Tidak";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

function Nilai({ v }: { v: unknown }) {
  if (Array.isArray(v)) {
    if (v.length === 0) return <p className="text-ink-2">Belum ada hasil.</p>;
    return (
      <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {v.map((item, i) => (
          <li key={i} className="flex gap-3 px-4 py-3">
            <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-bg text-sm font-bold text-ink">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <Baris v={item} />
            </div>
          </li>
        ))}
      </ol>
    );
  }
  if (v && typeof v === "object") {
    // Satu array di dalam objek (mis. { peringkat: [...] }) ditampilkan sebagai daftar.
    const entri = Object.entries(v as Record<string, unknown>);
    if (entri.length === 1 && Array.isArray(entri[0][1])) return <Nilai v={entri[0][1]} />;
    return (
      <dl className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface px-4">
        {entri.map(([k, x]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="shrink-0 text-sm text-ink-2">{label(k)}</dt>
            <dd className="num min-w-0 text-right font-semibold break-words text-ink">{teks(x, k)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return <p className="text-base text-ink">{teks(v)}</p>;
}

function Baris({ v }: { v: unknown }) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return <p className="font-semibold text-ink">{teks(v)}</p>;
  const o = v as Record<string, unknown>;
  const kNama = KUNCI_NAMA.find((k) => typeof o[k] === "string");
  const lain = Object.entries(o).filter(([k]) => k !== kNama);
  return (
    <>
      {kNama && <p className="truncate font-semibold text-ink">{String(o[kNama])}</p>}
      <dl className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
        {lain.map(([k, x]) => (
          <div key={k} className="flex gap-1">
            <dt className="text-ink-2">{label(k)}:</dt>
            <dd className="num font-semibold text-ink">{teks(x, k)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
