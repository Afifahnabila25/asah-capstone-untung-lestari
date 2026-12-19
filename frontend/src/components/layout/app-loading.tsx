import { Skeleton } from "@/components/ui/states";

export function AppLoading() {
  return (
    <div className="min-h-dvh lg:pl-62" aria-busy="true" aria-label="Memuat halaman">
      <div className="border-b border-line bg-surface">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center px-4 lg:px-8">
          <Skeleton className="h-5 w-32" />
        </div>
      </div>
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-4 lg:px-8">
        <Skeleton className="h-14 rounded-card" />
        <Skeleton className="h-14 rounded-card" />
        <Skeleton className="h-14 rounded-card" />
      </div>
    </div>
  );
}
