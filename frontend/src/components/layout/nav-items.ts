import {
  Building2,
  ChartColumn,
  Factory,
  History,
  LayoutDashboard,
  Lightbulb,
  Package,
  Receipt,
  Truck,
  Users,
  Warehouse,
  Wheat,
  type LucideIcon,
} from "lucide-react";

/** badge "ai": penanda fitur berbasis AI (ungu, warna simulasi). */
export type NavItem = { href: string; label: string; icon: LucideIcon; ready?: boolean; badge?: "ai" };
export type NavGroup = { label?: string; items: NavItem[] };

export const navGroups: NavGroup[] = [
  {
    items: [
      { href: "/dashboard", label: "Beranda", icon: LayoutDashboard, ready: true },
      { href: "/laporan", label: "Laporan", icon: ChartColumn, ready: true },
      { href: "/rekomendasi", label: "Rekomendasi", icon: Lightbulb, ready: true, badge: "ai" },
    ],
  },
  {
    label: "Gabah",
    items: [
      { href: "/pembelian", label: "Pembelian", icon: Wheat, ready: true },
      { href: "/lot", label: "Lot", icon: Package, ready: true },
    ],
  },
  {
    label: "Produksi",
    items: [{ href: "/produksi", label: "Pengeringan & Giling", icon: Factory, ready: true }],
  },
  {
    label: "Beras",
    items: [
      { href: "/stok", label: "Stok", icon: Warehouse, ready: true },
      { href: "/penjualan", label: "Penjualan", icon: Truck, ready: true },
    ],
  },
  {
    label: "Lainnya",
    items: [
      { href: "/biaya", label: "Biaya", icon: Receipt, ready: true },
      { href: "/riwayat", label: "Riwayat", icon: History, ready: true },
      { href: "/pengepul", label: "Pengepul", icon: Users, ready: true },
      { href: "/pabrik", label: "Pabrik", icon: Building2, ready: true },
    ],
  },
];

export const allNavItems = navGroups.flatMap((g) => g.items);
