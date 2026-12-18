import type { ReportName } from "@/types/reports";

const reports: ReportName[] = ["overview", "procurement", "production", "inventory-sales", "financial"];
const common = ["from", "to", "granularity", "page", "pageSize"];
const extra: Record<ReportName, string[]> = {
  overview: [], procurement: ["supplierId", "noteType"], production: ["status"],
  "inventory-sales": ["factoryId"], financial: [],
};

function validDate(value: string | null): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateReportQuery(name: string, query: URLSearchParams): string | null {
  if (!reports.includes(name as ReportName)) return "Laporan tidak dikenal.";
  const allowed = [...common, ...extra[name as ReportName]];
  for (const key of query.keys()) {
    if (!allowed.includes(key) || query.getAll(key).length !== 1) return "Parameter tidak didukung atau berulang.";
  }
  const from = query.get("from"), to = query.get("to");
  if (!validDate(from) || !validDate(to) || from! > to!) return "Periode tidak valid.";
  const granularity = query.get("granularity");
  if (granularity && !["day", "week", "month"].includes(granularity)) return "Granularitas tidak valid.";
  for (const key of ["page", "pageSize"]) {
    const value = query.get(key);
    if (value && (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)) ||
        (key === "pageSize" && Number(value) > 100))) return "Paginasi tidak valid.";
  }
  for (const key of extra[name as ReportName]) {
    const value = query.get(key);
    if (value !== null && (!value.trim() || value.length > 128)) return "Filter tidak valid.";
  }
  return null;
}
