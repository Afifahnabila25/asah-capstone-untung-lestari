import type { Metadata } from "next";
import { BiayaListView } from "@/features/biaya/list-view";

export const metadata: Metadata = { title: "Biaya Operasional" };

export default function Page() {
  return <BiayaListView />;
}
