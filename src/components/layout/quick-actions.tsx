"use client";
import Link from "next/link";
import { ChevronRight, Factory, Receipt, Truck, Wheat, Wind } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";

const actions = [
  { href: "/pembelian/baru", label: "Beli gabah", text: "Nota dari satu atau beberapa pengepul", icon: Wheat, ready: true },
  { href: "/produksi/pengeringan/baru", label: "Mulai pengeringan", text: "Masukkan lot ke kloter pengeringan", icon: Wind, ready: true },
  { href: "/produksi/penggilingan/baru", label: "Mulai penggilingan", text: "Giling gabah kering per kloter", icon: Factory, ready: true },
  { href: "/penjualan/baru", label: "Jual beras", text: "Penjualan ke pabrik", icon: Truck, ready: true },
  { href: "/biaya/baru", label: "Catat biaya", text: "Ongkos pekerja, listrik, solar", icon: Receipt, ready: true },
];

/** Lembar "Catat": semua jenis pencatatan dari satu tombol. */
export function QuickActionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Catat apa?" description="Pilih jenis catatan.">
      <ul className="-mx-2 flex flex-col">
        {actions.map((a) => (
          <li key={a.label}>
            <Link
              href={a.href}
              onClick={onClose}
              className="flex min-h-16 items-center gap-3.5 rounded-card px-2 py-2.5 hover:bg-bg active:bg-line/60"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-tint text-brand">
                <a.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">
                  {a.label}
                  {!a.ready && <span className="ml-2 text-sm font-normal text-ink-2">segera</span>}
                </span>
                <span className="block text-sm text-ink-2">{a.text}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
