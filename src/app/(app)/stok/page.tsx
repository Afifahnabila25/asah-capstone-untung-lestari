import type { Metadata } from "next";
import { StokView } from "@/features/stok/stok-view";

export const metadata: Metadata = { title: "Stok Beras" };

export default function Page() {
  return <StokView />;
}
