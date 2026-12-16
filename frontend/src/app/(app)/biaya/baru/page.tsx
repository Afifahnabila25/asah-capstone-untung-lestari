import { FormSegar } from "@/components/layout/form-segar";
import type { Metadata } from "next";
import { BiayaForm } from "@/features/biaya/biaya-form";

export const metadata: Metadata = { title: "Catat Biaya" };

export default function Page() {
  return <FormSegar><BiayaForm /></FormSegar>;
}
