"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/api/client";
import { authAdapter } from "@/lib/auth";

/** Menyalakan MSW (data contoh) sebelum halaman memanggil API. */
function MockGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!env.mocking);
  useEffect(() => {
    if (!env.mocking) return;
    let alive = true;
    // Khusus mode contoh: ?masuk_contoh=1 langsung membuat sesi contoh (untuk demo & tangkapan layar).
    if (new URLSearchParams(window.location.search).has("masuk_contoh")) authAdapter.save("contoh_token");
    import("@/mocks/browser")
      .then(({ startWorker }) => startWorker())
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready ? <>{children}</> : null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 1,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MockGate>{children}</MockGate>
      </ToastProvider>
    </QueryClientProvider>
  );
}
