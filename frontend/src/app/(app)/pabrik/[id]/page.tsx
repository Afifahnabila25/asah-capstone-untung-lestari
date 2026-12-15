import type { Metadata } from "next";
import { KontakDetailView } from "@/features/master/kontak-detail";

export const metadata: Metadata = { title: "Pabrik" };

export default async function Page({ params }: PageProps<"/pabrik/[id]">) {
  const { id } = await params;
  return <KontakDetailView jenis="pabrik" id={id} />;
}
