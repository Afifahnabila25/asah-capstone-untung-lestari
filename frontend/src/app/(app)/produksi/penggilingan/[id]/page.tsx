import type { Metadata } from "next";
import { KloterDetailView } from "@/features/produksi/detail-view";

export const metadata: Metadata = { title: "Kloter Penggilingan" };

export default async function Page({ params }: PageProps<"/produksi/penggilingan/[id]">) {
  const { id } = await params;
  return <KloterDetailView jenis="penggilingan" id={id} />;
}
