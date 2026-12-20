import type { Metadata } from "next";
import { DashboardFrame } from "./dashboard-frame";

export const metadata: Metadata = {
  title: "Laporan",
};

export default function Page() {
  return (
    <div className="w-full">
      <DashboardFrame />
    </div>
  );
}
