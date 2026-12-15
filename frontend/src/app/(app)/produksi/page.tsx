import { Suspense } from "react";
import type { Metadata } from "next";
import { ProduksiListView } from "@/features/produksi/list-view";

export const metadata: Metadata = { title: "Pengeringan & Giling" };

export default function Page() {
  return (
    <Suspense>
      <ProduksiListView />
    </Suspense>
  );
}
