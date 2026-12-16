import { Suspense } from "react";
import type { Metadata } from "next";
import { RiwayatView } from "@/features/riwayat/list-view";

export const metadata: Metadata = { title: "Riwayat" };

export default function Page() {
  return (
    <Suspense>
      <RiwayatView />
    </Suspense>
  );
}
