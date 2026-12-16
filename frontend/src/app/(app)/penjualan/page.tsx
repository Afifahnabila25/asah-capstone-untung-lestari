import type { Metadata } from "next";
import { PenjualanListView } from "@/features/penjualan/list-view";

export const metadata: Metadata = { title: "Penjualan Beras" };

export default function Page() {
  return <PenjualanListView />;
}
