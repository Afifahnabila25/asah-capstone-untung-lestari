"use client";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authAdapter } from "@/lib/auth";
import { useMe } from "@/features/auth/hooks";
import { ErrorState, Skeleton } from "@/components/ui/states";

/**
 * Pelindung halaman. Berlaku untuk JWT maupun cookie: sumber kebenaran adalah GET /auth/me.
 * 401 ditangani api() (hapus sesi + ke /login).
 */
const noopSubscribe = () => () => {};

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  // null di server (belum tahu), true/false di browser.
  const hasSession = useSyncExternalStore<boolean | null>(
    noopSubscribe,
    () => authAdapter.hasSession(),
    () => null,
  );

  useEffect(() => {
    if (hasSession === false) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [hasSession, router, pathname]);

  const me = useMe(hasSession === true);

  if (hasSession !== true || me.isPending) {
    return (
      <div className="min-h-dvh lg:pl-62" aria-busy="true" aria-label="Memuat">
        <div className="h-40 bg-brand" />
        <div className="mx-auto -mt-10 grid max-w-5xl grid-cols-2 gap-3 px-4 lg:grid-cols-4 lg:px-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-card" />
          ))}
        </div>
      </div>
    );
  }
  if (me.isError) {
    return <ErrorState className="min-h-dvh justify-center" text="Gagal memeriksa sesi masuk." onRetry={() => me.refetch()} />;
  }
  return <>{children}</>;
}
