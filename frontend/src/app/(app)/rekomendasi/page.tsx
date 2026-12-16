import type { Metadata } from "next";
import { RekomendasiView } from "@/features/rekomendasi/rekomendasi-view";

export const metadata: Metadata = { title: "Rekomendasi" };

export default function Page() {
  return <RekomendasiView />;
}
