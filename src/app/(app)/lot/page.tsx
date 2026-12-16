import { Suspense } from "react";
import type { Metadata } from "next";
import { LotListView } from "@/features/lot/list-view";

export const metadata: Metadata = { title: "Lot Gabah" };

export default function Page() {
  return (
    <Suspense>
      <LotListView />
    </Suspense>
  );
}
