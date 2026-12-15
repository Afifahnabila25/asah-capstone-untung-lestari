import { FormSegar } from "@/components/layout/form-segar";
import { Suspense } from "react";
import type { Metadata } from "next";
import { KloterForm } from "@/features/produksi/kloter-form";

export const metadata: Metadata = { title: "Mulai Penggilingan" };

export default function Page() {
  return (
    <Suspense>
      <FormSegar><KloterForm jenis="penggilingan" /></FormSegar>
    </Suspense>
  );
}
