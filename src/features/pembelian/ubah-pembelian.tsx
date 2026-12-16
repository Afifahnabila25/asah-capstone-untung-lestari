"use client";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { ApiError } from "@/lib/api/client";
import { usePembelian } from "./hooks";
import { PembelianForm } from "./pembelian-form";

export function UbahPembelian({ id }: { id: string }) {
  const q = usePembelian(id);
  if (q.data) return <PembelianForm ubah={q.data} />;
  const notFound = q.error instanceof ApiError && q.error.status === 404;
  return (
    <>
      <PageHeader title="Ubah Pembelian" backHref={`/pembelian/${id}`} narrow />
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
