"use client";
import Link from "next/link";
import { ChevronRight, LogOut } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { NavBadge } from "@/components/layout/nav-badge";
import { navGroups } from "@/components/layout/nav-items";
import { useLogout } from "@/features/auth/hooks";
import { env } from "@/lib/env";

export default function MenuPage() {
  const logout = useLogout();
  return (
    <>
      <PageHeader title="Menu" />
      <div className="mx-auto max-w-2xl px-4 pt-3 pb-10">
        {navGroups.map((g, gi) => (
          <section key={gi} className="mt-4">
            {g.label && <h2 className="mb-1.5 px-1 text-sm font-semibold text-ink-2">{g.label}</h2>}
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {g.items.map((it) => (
                <li key={it.href}>
                  <Link href={it.href} className="flex min-h-14 items-center gap-3 px-4 hover:bg-bg">
                    <it.icon className="size-5 text-ink-2" aria-hidden />
                    <span className="flex-1 font-medium text-ink">{it.label}</span>
                    <NavBadge badge={it.badge} />
                    {!it.ready && <span className="text-sm text-ink-2">segera</span>}
                    <ChevronRight className="size-5 text-ink-3" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <button
          type="button"
          onClick={() => logout.mutate()}
          className="mt-6 flex min-h-14 w-full items-center gap-3 rounded-card border border-line bg-surface px-4 font-medium text-danger hover:bg-danger-tint"
        >
          <LogOut className="size-5" aria-hidden /> Keluar
        </button>
        {env.mocking && <p className="mt-4 px-1 text-sm text-ink-2">Mode data contoh aktif. Semua angka adalah contoh.</p>}
      </div>
    </>
  );
}
