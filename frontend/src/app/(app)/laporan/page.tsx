import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardFrame } from "./dashboard-frame";

export const metadata: Metadata = {
  title: "Laporan",
};

export default function Page() {
  return (
    <>
      <PageHeader title="Laporan" />
      <div className="w-full px-4 pt-4 pb-6 lg:px-6">
        <DashboardFrame />
      </div>
    </>
  );
}
