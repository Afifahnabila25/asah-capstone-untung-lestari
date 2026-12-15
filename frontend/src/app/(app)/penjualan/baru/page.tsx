import { FormSegar } from "@/components/layout/form-segar";
import type { Metadata } from "next";
import { PenjualanForm } from "@/features/penjualan/penjualan-form";

export const metadata: Metadata = { title: "Catat Penjualan Beras" };

export default function Page() {
  return <FormSegar><PenjualanForm /></FormSegar>;
}
