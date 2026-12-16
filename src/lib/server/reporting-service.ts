import "server-only";
import { getDashboardData, getMetadata, type DashboardFilters } from "./dashboard-repository";
import type { ReportName } from "@/types/reports";

export async function loadMetadata() {
  return getMetadata();
}

export async function loadReport(report: ReportName, filters: DashboardFilters) {
  const data = await getDashboardData(report, filters);
  return {
    data: {
      ...data,
      kpis: data.summary,
      series: { primary: data.primary, secondary: data.secondary, status: data.status },
      rows: data.detail,
    },
    meta: {
      from: filters.from,
      to: filters.to,
      mode: "live",
      provenance: "mixed",
      generatedAt: new Date().toISOString(),
      warnings: data.warnings,
    },
  };
}
