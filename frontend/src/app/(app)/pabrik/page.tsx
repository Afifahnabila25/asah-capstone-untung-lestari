import type { Metadata } from "next";
import { KontakListView } from "@/features/master/kontak-list";

export const metadata: Metadata = { title: "Pabrik" };

export default function Page() {
  return <KontakListView jenis="pabrik" />;
}
