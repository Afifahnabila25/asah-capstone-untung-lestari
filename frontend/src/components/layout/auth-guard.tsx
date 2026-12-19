"use client";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authAdapter } from "@/lib/auth";
import { useMe } from "@/features/auth/hooks";
import { ErrorState } from "@/components/ui/states";
import { AppLoading } from "./app-loading";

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
    return <AppLoading />;
  }
  if (me.isError) {
    return <ErrorState className="min-h-dvh justify-center" text="Gagal memeriksa sesi masuk." onRetry={() => me.refetch()} />;
  }
  return <>{children}</>;
}
