import type { Metadata } from "next";
import { KontakListView } from "@/features/master/kontak-list";

export const metadata: Metadata = { title: "Pengepul" };

export default function Page() {
  return <KontakListView jenis="pengepul" />;
}
