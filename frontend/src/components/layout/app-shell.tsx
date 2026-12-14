"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Factory, LayoutDashboard, LogOut, Menu, Plus, Truck, Wheat } from "lucide-react";
import { cn } from "@/lib/cn";
import { env } from "@/lib/env";
import { useLogout } from "@/features/auth/hooks";
import { NavBadge } from "./nav-badge";
import { navGroups } from "./nav-items";
import { QuickActionSheet } from "./quick-actions";

const mobileNav = [
  { href: "/dashboard", label: "Beranda", icon: LayoutDashboard },
  { href: "/pembelian", label: "Pembelian", icon: Wheat },
  { href: "/produksi", label: "Produksi", icon: Factory },
  { href: "/penjualan", label: "Penjualan", icon: Truck },
  { href: "/menu", label: "Menu", icon: Menu },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

const CatatCtx = createContext<() => void>(() => {});
/** Membuka lembar "Catat" dari halaman mana pun. */
export const useOpenCatat = () => useContext(CatatCtx);

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [catat, setCatat] = useState(false);
  const logout = useLogout();
  // Halaman form ("/baru", "/ubah") memakai mode fokus: navigasi bawah disembunyikan.
  const fokus = /\/(baru|ubah)$/.test(pathname);

  return (
    <div className="min-h-dvh lg:pl-62">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-62 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG statis kecil, tidak perlu optimasi gambar */}
          <img src="/logo-ud-ul.svg" alt="" width={36} height={36} className="size-9 shrink-0" />
          <span className="min-w-0 truncate text-base font-bold tracking-tight whitespace-nowrap text-ink">UD Untung Lestari</span>
        </div>
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={() => setCatat(true)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-control bg-brand font-semibold text-on-brand shadow-card hover:bg-brand-press"
          >
            <Plus className="size-5" aria-hidden /> Catat
          </button>
        </div>
        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 pb-4">
          {navGroups.map((g, gi) => (
            <div key={gi} className="mt-3 first:mt-1">
              {g.label && <p className="px-2.5 pb-1 text-sm font-semibold text-ink-2">{g.label}</p>}
              <ul className="flex flex-col gap-0.5">
                {g.items.map((it) => {
                  const on = isActive(pathname, it.href);
                  return (
                    <li key={it.href}>
                      <Link
                        href={it.href}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                          "flex h-10 items-center gap-3 rounded-[8px] px-2.5 text-[15px] font-medium",
                          on ? "bg-brand-tint text-brand" : "text-ink hover:bg-bg",
                        )}
                      >
                        <it.icon className={cn("size-[18px]", on ? "text-brand" : "text-ink-2")} aria-hidden />
                        {it.label}
                        <NavBadge badge={it.badge} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          {env.mocking && (
            <p className="mb-2 rounded-[8px] bg-warn-tint px-2.5 py-2 text-sm text-warn">Mode data contoh: angka bukan data usaha.</p>
          )}
          <button
            type="button"
            onClick={() => logout.mutate()}
            className="flex h-10 w-full items-center gap-3 rounded-[8px] px-2.5 text-[15px] font-medium text-ink hover:bg-bg"
          >
            <LogOut className="size-[18px] text-ink-2" aria-hidden /> Keluar
          </button>
        </div>
      </aside>

      <main className={cn(fokus ? "pb-0" : "pb-[calc(var(--spacing-nav)+env(safe-area-inset-bottom))]", "lg:pb-10")}>
        <CatatCtx.Provider value={() => setCatat(true)}>{children}</CatatCtx.Provider>
      </main>

      {/* Navigasi bawah ponsel */}
      <nav
        aria-label="Menu utama"
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden",
          fokus && "hidden",
        )}
      >
        <ul className="grid h-nav grid-cols-5">
          {mobileNav.map((it) => {
            // Halaman yang dibuka dari Menu (Lot, Stok, dst.) menyalakan slot Menu.
            const on =
              isActive(pathname, it.href) ||
              (it.href === "/menu" && !mobileNav.some((m) => m.href !== "/menu" && isActive(pathname, m.href)));
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-full flex-col items-center justify-center gap-1 text-[12.5px] font-semibold",
                    on ? "text-brand" : "text-ink-2",
                  )}
                >
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", on && "bg-brand-tint")}>
                    <it.icon className="size-[22px]" aria-hidden strokeWidth={on ? 2.25 : 2} />
                  </span>
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <QuickActionSheet open={catat} onClose={() => setCatat(false)} />
    </div>
  );
}

