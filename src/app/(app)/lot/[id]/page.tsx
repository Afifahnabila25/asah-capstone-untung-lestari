import type { Metadata } from "next";
import { LotDetailView } from "@/features/lot/detail-view";

export const metadata: Metadata = { title: "Detail Lot" };

export default async function Page({ params }: PageProps<"/lot/[id]">) {
  const { id } = await params;
  return <LotDetailView id={id} />;
}
