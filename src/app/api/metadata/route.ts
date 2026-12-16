import { NextResponse } from "next/server";
import { authorizeLiveRequest } from "@/lib/server/authorization";
import { loadMetadata } from "@/lib/server/reporting-service";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  const authorization = await authorizeLiveRequest(request);
  if (!authorization.authorized) return NextResponse.json({error:{code:authorization.code,message:"Akses data belum tersedia."}}, {status:authorization.status,headers});
  try { return NextResponse.json({data:await loadMetadata()}, {headers}); }
  catch { return NextResponse.json({error:{code:"METADATA_UNAVAILABLE",message:"Metadata belum dapat dimuat."}}, {status:500,headers}); }
}
