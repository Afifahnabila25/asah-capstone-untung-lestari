import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col bg-surface sm:items-center sm:justify-center sm:bg-bg sm:px-4">
      <div className="bg-brand px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-10 text-on-brand sm:hidden">
        <p className="text-sm font-medium text-on-brand-2">
          Pencatatan penggilingan
        </p>
        <p className="mt-1 text-2xl font-extrabold tracking-tight">
          UD Untung Lestari
        </p>
      </div>
      <div className="w-full flex-1 px-5 pt-7 pb-10 sm:max-w-sm sm:flex-none sm:rounded-card sm:border sm:border-line sm:bg-surface sm:p-8 sm:shadow-card">
        <div className="mb-6 hidden sm:block">
          <p className="text-sm font-medium text-ink-2">
            Pencatatan penggilingan
          </p>
          <p className="text-2xl font-extrabold tracking-tight text-ink">
            UD Untung Lestari
          </p>
        </div>
        <h1 className="text-xl font-bold text-ink">Masuk</h1>

        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
