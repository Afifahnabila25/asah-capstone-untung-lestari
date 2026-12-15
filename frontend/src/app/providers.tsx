"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useState, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { ApiError } from "@/lib/api/client";

function RouteLoadingFallback() {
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

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (count, err) =>
              !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>
      </ToastProvider>
    </QueryClientProvider>
  );
}
