import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AuthGuard } from "@/components/layout/auth-guard";

function AuthLoadingFallback() {
  return (
    <div className="min-h-dvh lg:pl-62" aria-busy="true" aria-label="Memuat">
      <div className="h-40 bg-brand" />
      <div className="mx-auto -mt-10 grid max-w-5xl grid-cols-2 gap-3 px-4 lg:grid-cols-4 lg:px-8">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-card bg-muted" />
        ))}
      </div>
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<AuthLoadingFallback />}>
      <AuthGuard>
        <AppShell>{children}</AppShell>
      </AuthGuard>
    </Suspense>
  );
}
