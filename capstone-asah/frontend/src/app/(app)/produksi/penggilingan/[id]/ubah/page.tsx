import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSegar } from "@/components/layout/form-segar";
import { UbahKloter } from "@/features/produksi/ubah-kloter";

export const metadata: Metadata = { title: "Ubah Kloter Penggilingan" };

export default async function Page({ params }: PageProps<"/produksi/penggilingan/[id]/ubah">) {
  const { id } = await params;
  return (
    <Suspense>
      <FormSegar>
        <UbahKloter jenis="penggilingan" id={id} />
      </FormSegar>
    </Suspense>
  );
}
