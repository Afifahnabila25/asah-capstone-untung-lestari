"use client";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { ApiError } from "@/lib/api/client";
import { useKloter } from "./hooks";
import { KloterForm } from "./kloter-form";
import { kodeKloter, type Jenis } from "./jenis";

/** Memuat kloter lalu membuka KloterForm dalam mode ubah. */
export function UbahKloter({ jenis, id }: { jenis: Jenis; id: string }) {
  const q = useKloter(jenis, id);
  if (q.data) return <KloterForm jenis={jenis} ubah={q.data} />;
  const judul = `Ubah Kloter ${/^\d+$/.test(id) ? kodeKloter(jenis, Number(id)) : id}`;
  const notFound = q.error instanceof ApiError && q.error.status === 404;
  return (
    <>
      <PageHeader title={judul} backHref={`/produksi/${jenis}/${id}`} narrow />
      <div className="mx-auto max-w-2xl px-4 pt-5 lg:px-8">
        {q.isError ? (
          <div className="rounded-card border border-line bg-surface">
            <ErrorState notFound={notFound} onRetry={notFound ? undefined : () => q.refetch()} />
          </div>
        ) : (
          <Skeleton className="h-64 rounded-card" />
        )}
      </div>
    </>
  );
}
