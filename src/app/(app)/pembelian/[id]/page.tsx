import type { Metadata } from "next";
import { PembelianDetailView } from "@/features/pembelian/detail-view";

export const metadata: Metadata = { title: "Detail Pembelian" };

export default async function Page({ params }: PageProps<"/pembelian/[id]">) {
  const { id } = await params;
  return <PembelianDetailView id={id} />;
}
