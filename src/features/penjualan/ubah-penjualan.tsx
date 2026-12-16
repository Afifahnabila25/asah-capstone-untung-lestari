"use client";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { ApiError } from "@/lib/api/client";
import { usePenjualan } from "./hooks";
import { PenjualanForm } from "./penjualan-form";

export function UbahPenjualan({ id }: { id: string }) {
  const q = usePenjualan(id);
  if (q.data) return <PenjualanForm ubah={q.data} />;
  const notFound = q.error instanceof ApiError && q.error.status === 404;
  return (
    <>
      <PageHeader title="Ubah Penjualan" backHref={`/penjualan/${id}`} narrow />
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
