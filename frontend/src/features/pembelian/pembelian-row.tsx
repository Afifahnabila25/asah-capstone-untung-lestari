import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatKg, formatRupiah, formatTanggal } from "@/lib/format";
import type { PembelianRingkas } from "@/types/contract";

export function PembelianRow({ p }: { p: PembelianRingkas }) {
  return (
    <li>
      <Link href={`/pembelian/${p.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-bg">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold text-ink">{formatTanggal(p.tanggal)}</span>
          <span className="block text-sm text-ink-2">
            {p.tipe_nota === "gabungan" ? "Gabungan" : "Tunggal"} · No. {p.id}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="num block text-base font-bold text-ink">{formatKg(p.total_berat_gabah)}</span>
          <span className="num block text-sm text-ink-2">{formatRupiah(p.total_pembelian)}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
      </Link>
    </li>
  );
}
