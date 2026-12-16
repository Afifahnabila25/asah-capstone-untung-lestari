import { FormSegar } from "@/components/layout/form-segar";
import type { Metadata } from "next";
import { PembelianForm } from "@/features/pembelian/pembelian-form";

export const metadata: Metadata = { title: "Catat Pembelian Gabah" };

export default function Page() {
  return <FormSegar><PembelianForm /></FormSegar>;
}
