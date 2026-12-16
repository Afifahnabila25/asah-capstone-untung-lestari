import type { Metadata } from "next";
import { KontakDetailView } from "@/features/master/kontak-detail";

export const metadata: Metadata = { title: "Pengepul" };

export default async function Page({ params }: PageProps<"/pengepul/[id]">) {
  const { id } = await params;
  return <KontakDetailView jenis="pengepul" id={id} />;
}
