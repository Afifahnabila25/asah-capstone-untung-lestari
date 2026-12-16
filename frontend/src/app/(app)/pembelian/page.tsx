import type { Metadata } from "next";
import { PembelianListView } from "@/features/pembelian/list-view";

export const metadata: Metadata = { title: "Pembelian Gabah" };

export default function Page() {
  return <PembelianListView />;
}
