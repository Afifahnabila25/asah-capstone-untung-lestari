"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, ChevronRight, Plus, Search, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader, StickyAction } from "@/components/layout/page-header";
import type { Pabrik, Pengepul } from "@/types/contract";
import { usePabrikList, usePengepulList, type JenisKontak } from "./hooks";
import { KontakFormSheet } from "./kontak-form";
import { LABEL_KONTAK } from "./kontak";

export function KontakListView({ jenis }: { jenis: JenisKontak }) {
  return jenis === "pengepul" ? <DaftarPengepul /> : <DaftarPabrik />;
}
function DaftarPengepul() {
  return <Daftar jenis="pengepul" q={usePengepulList()} />;
}
function DaftarPabrik() {
  return <Daftar jenis="pabrik" q={usePabrikList()} />;
}

type Q = { data?: (Pengepul | Pabrik)[]; isPending: boolean; isError: boolean; refetch: () => unknown };

function Daftar({ jenis, q }: { jenis: JenisKontak; q: Q }) {
  const L = LABEL_KONTAK[jenis];
  const router = useRouter();
  const [cari, setCari] = useState("");
  const [tambah, setTambah] = useState(false);
  const semua = [...(q.data ?? [])].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  const k = cari.trim().toLowerCase();
  const hasil = k ? semua.filter((x) => `${x.nama} ${x.alamat} ${x.no_telepon}`.toLowerCase().includes(k)) : semua;
  const Ikon = jenis === "pengepul" ? Users : Building2;

  const tombolTambah = (block?: boolean) => (
    <Button size={block ? "md" : "sm"} block={block} icon={<Plus className={block ? "size-5" : "size-4"} aria-hidden />} onClick={() => setTambah(true)}>
      Tambah {L.satu}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={L.judul}
        description={q.data ? `${semua.length} ${L.satu} tercatat` : undefined}
        actions={<span className="hidden lg:block">{tombolTambah()}</span>}
      />
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:px-8 lg:pb-10">
        {q.isPending ? (
          <Skeleton className="h-64 rounded-card" />
        ) : q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState onRetry={() => q.refetch()} />
          </div>
        ) : semua.length === 0 ? (
          <div className="rounded-card border border-line bg-surface">
            <EmptyState icon={<Ikon className="size-6" aria-hidden />} title={`Belum ada ${L.satu}`} text={L.kosong} action={tombolTambah()} />
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-2" aria-hidden />
              <input
                type="search"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari nama, alamat, atau telepon"
                aria-label={`Cari ${L.satu}`}
                className="h-12 w-full rounded-control border border-line-strong bg-surface pr-12 pl-11 text-base text-ink hover:border-ink-3 focus:border-brand focus:ring-3 focus:ring-brand/20 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {cari && (
                <button
                  type="button"
                  onClick={() => setCari("")}
                  aria-label="Hapus pencarian"
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center text-ink-2 hover:text-ink"
                >
                  <X className="size-5" aria-hidden />
                </button>
              )}
            </div>
            {hasil.length === 0 ? (
              <div className="mt-4 rounded-card border border-line bg-surface">
                <EmptyState text={`Tidak ada ${L.satu} yang cocok dengan "${cari.trim()}".`} />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {hasil.map((x) => (
                  <li key={x.id}>
                    <Link href={`/${jenis}/${x.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-bg">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-base font-semibold text-ink">{x.nama}</span>
                          {"status" in x && x.status && x.status !== "aktif" && <Badge tone="neutral">{x.status}</Badge>}
                        </span>
                        <span className="block truncate text-sm text-ink-2">
                          {[x.alamat, x.no_telepon].filter(Boolean).join(" · ") || "Alamat dan telepon belum diisi"}
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <StickyAction>{tombolTambah(true)}</StickyAction>
      <KontakFormSheet jenis={jenis} open={tambah} onClose={() => setTambah(false)} onTersimpan={(x) => router.push(`/${jenis}/${x.id}`)} />
    </>
  );
}
