import { NextResponse } from "next/server";
import { authorizeLiveRequest } from "@/lib/server/authorization";
import { loadReport } from "@/lib/server/reporting-service";
import { validateReportQuery } from "@/lib/metrics/validate-report-query";
import type { ReportName } from "@/types/reports";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, context: { params: Promise<{ report: string }> }) {
  if (!authorizeLiveRequest().authorized) return NextResponse.json({error:{code:"AUTH_UNAVAILABLE",message:"Akses data belum tersedia."}}, {status:503,headers});
  const { report } = await context.params;
  const query = new URL(request.url).searchParams;
  const invalid = validateReportQuery(report, query);
  if (invalid) return NextResponse.json({error:{code:"INVALID_QUERY",message:invalid}}, {status:400,headers});
  if (query.has("granularity") || query.has("page") || query.has("pageSize")) {
    return NextResponse.json({error:{code:"UNSUPPORTED_QUERY",message:"Parameter ini belum didukung."}}, {status:400,headers});
  }
  try {
    const from = query.get("from")!, to = query.get("to")!;
    const result = await loadReport(report as ReportName, {
      from, to, supplierId:query.get("supplierId") ?? undefined,
      noteType:query.get("noteType") ?? undefined, factoryId:query.get("factoryId") ?? undefined, status:query.get("status") ?? undefined,
    });
    return NextResponse.json(result, {headers});
  } catch {
    return NextResponse.json({error:{code:"REPORT_UNAVAILABLE",message:"Laporan belum dapat dimuat. Coba lagi."}}, {status:500,headers});
  }
}
