import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSegar } from "@/components/layout/form-segar";
import { UbahPenjualan } from "@/features/penjualan/ubah-penjualan";

export const metadata: Metadata = { title: "Ubah Penjualan" };

export default async function Page({ params }: PageProps<"/penjualan/[id]/ubah">) {
  const { id } = await params;
  return (
    <Suspense>
      <FormSegar>
        <UbahPenjualan id={id} />
      </FormSegar>
    </Suspense>
  );
}
