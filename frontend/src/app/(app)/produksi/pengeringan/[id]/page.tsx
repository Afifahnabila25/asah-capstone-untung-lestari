import type { Metadata } from "next";
import { KloterDetailView } from "@/features/produksi/detail-view";

export const metadata: Metadata = { title: "Kloter Pengeringan" };

export default async function Page({ params }: PageProps<"/produksi/pengeringan/[id]">) {
  const { id } = await params;
  return <KloterDetailView jenis="pengeringan" id={id} />;
}
