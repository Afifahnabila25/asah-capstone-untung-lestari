import { Suspense } from "react";
import type { Metadata } from "next";
import { PenjualanDetailView } from "@/features/penjualan/detail-view";

export const metadata: Metadata = { title: "Detail Penjualan" };

export default async function Page({ params }: PageProps<"/penjualan/[id]">) {
  const { id } = await params;
  return (
    <Suspense>
      <PenjualanDetailView id={id} />
    </Suspense>
  );
}
