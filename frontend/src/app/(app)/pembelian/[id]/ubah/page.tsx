import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSegar } from "@/components/layout/form-segar";
import { UbahPembelian } from "@/features/pembelian/ubah-pembelian";

export const metadata: Metadata = { title: "Ubah Pembelian" };

export default async function Page({ params }: PageProps<"/pembelian/[id]/ubah">) {
  const { id } = await params;
  return (
    <Suspense>
      <FormSegar>
        <UbahPembelian id={id} />
      </FormSegar>
    </Suspense>
  );
}
