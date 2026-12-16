"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dateLabel, formatNumber, kg, percent, rupiah } from "@/lib/format";
import type { DashboardData, ReportRow } from "@/lib/server/dashboard-repository";
import type { ReportName } from "@/types/reports";
import { useDashboardSession } from "@/app/providers";

type Option = {id:string;name:string};
type Metadata = {from:string|null;to:string|null;suppliers:Option[];factories:Option[];noteTypes:string[];statuses:string[]};
const tabs: {id:ReportName;label:string}[] = [
  {id:"overview",label:"Ringkasan"}, {id:"procurement",label:"Pembelian"},
  {id:"production",label:"Produksi"}, {id:"inventory-sales",label:"Stok & Penjualan"},
  {id:"financial",label:"Keuangan"},
];
const colors = ["#0b6e5a","#65aa8a","#b54708"];
function number(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(value);
  return Number.isFinite(result) && Math.abs(result) <= Number.MAX_SAFE_INTEGER ? result : null;
}
function show(value:unknown, unit:"kg"|"rp"|"percent"|"count") {
  const n=number(value);
  return n===null ? "—" : unit==="kg" ? kg(n) : unit==="rp" ? rupiah(n) : unit==="percent" ? percent(n) : formatNumber(n);
}
function month(value:unknown) {
  if(typeof value!=="string") return "—";
  return new Intl.DateTimeFormat("id-ID",{month:"short",year:"2-digit",timeZone:"UTC"}).format(new Date(value+"T00:00:00Z"));
}
function Chart({title,description,rows,keys,unit="kg",horizontal=false}:{title:string;description:string;rows:Record<string,string|number|null>[];keys:string[];unit?:"kg"|"rp"|"percent";horizontal?:boolean}) {
  return <section className="panel"><div className="panel-heading"><h2>{title}</h2><p>{description}</p></div>{rows.length?<div className="chart" role="img" aria-label={title}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} layout={horizontal?"vertical":"horizontal"} margin={{top:10,right:15,left:0,bottom:0}}><CartesianGrid stroke="#edf0ef" vertical={false}/><XAxis type={horizontal?"number":"category"} dataKey={horizontal?undefined:"label"} tickLine={false} axisLine={false} fontSize={11}/><YAxis type={horizontal?"category":"number"} dataKey={horizontal?"label":undefined} width={horizontal?110:55} tickLine={false} axisLine={false} fontSize={11}/><Tooltip formatter={v=>show(v,unit)}/><Legend/>{keys.map((key,i)=><Bar key={key} dataKey={key} fill={colors[i]} radius={[3,3,0,0]}/>)}</BarChart></ResponsiveContainer></div>:<div className="empty">Tidak ada data untuk periode ini.</div>}</section>;
}
function Table({title,description,columns,rows}:{title:string;description:string;columns:string[];rows:string[][]}) {
  const [sort,setSort]=useState({column:0,ascending:true});
  const [page,setPage]=useState(0);
  const sorted=[...rows].sort((a,b)=>a[sort.column].localeCompare(b[sort.column],"id",{numeric:true})*(sort.ascending?1:-1));
  const current=Math.min(page,Math.max(0,Math.ceil(sorted.length/10)-1));
  return <section className="panel"><div className="panel-heading"><h2>{title}</h2><p>{description}</p></div>{rows.length?<><div className="table-scroll"><table><thead><tr>{columns.map((column,i)=><th key={column}><button onClick={()=>{setSort({column:i,ascending:sort.column===i?!sort.ascending:true});setPage(0)}}>{column} ↕</button></th>)}</tr></thead><tbody>{sorted.slice(current*10,current*10+10).map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>{sorted.length>10&&<div className="meta-line"><button className="button secondary" disabled={current===0} onClick={()=>setPage(current-1)}>Sebelumnya</button><span>Halaman {current+1} dari {Math.ceil(sorted.length/10)}</span><button className="button secondary" disabled={(current+1)*10>=sorted.length} onClick={()=>setPage(current+1)}>Berikutnya</button></div>}</>:<div className="empty">Tidak ada data untuk periode ini.</div>}</section>;
}
function series(rows:ReportRow[],labelKey:string,keys:Record<string,string>) {
  return rows.map(row=>{const out:Record<string,string|number|null>={label:labelKey==="period"?month(row.period):String(row[labelKey]??"Tidak tercatat")};for(const [label,key] of Object.entries(keys))out[label]=number(row[key]);return out;});
}
function combine(...sources:{rows:ReportRow[];field:string;label:string}[]) {
  const map=new Map<string,Record<string,string|number|null>>();
  for(const source of sources) for(const row of source.rows) {
    const period=String(row.period);const current=map.get(period)??{label:month(period),period};
    current[source.label]=number(row[source.field]);map.set(period,current);
  }
  return [...map.values()].sort((a,b)=>String(a.period).localeCompare(String(b.period)));
}
function stockChart(rows:ReportRow[], opening:unknown) {
  return rows.reduce<{ balance:number|null; rows:Record<string,string|number|null>[] }>((result,row)=>{
    const incoming=number(row.incoming),outgoing=number(row.outgoing);
    const balance=result.balance===null||incoming===null||outgoing===null?null:result.balance+incoming-outgoing;
    return {balance,rows:[...result.rows,{label:month(row.period),Masuk:incoming,Keluar:outgoing,Saldo:balance}]};
  },{balance:number(opening),rows:[]}).rows;
}
async function getJson<T>(url:string, signal:AbortSignal, token:string|null, clear:()=>void):Promise<T> {
  const response=await fetch(url,{signal,cache:"no-store",headers:token?{Authorization:`Bearer ${token}`}:{}});
  if(response.status===401)clear();
  if(!response.ok) throw new Error("Laporan tidak dapat dimuat.");
  return response.json() as Promise<T>;
}
export default function LiveDashboard() {
  const {token,clear}=useDashboardSession();
  const sessionReady=process.env.NODE_ENV==="development" || Boolean(token);
  const queryClient=useQueryClient();
  const initialized=useRef(false);
  const [tab,setTab]=useState<ReportName>("overview");
  const [from,setFrom]=useState(""),[to,setTo]=useState("");
  const [supplier,setSupplier]=useState(""),[noteType,setNoteType]=useState(""),[factory,setFactory]=useState("");
  const [status,setStatus]=useState("");
  const metadataQuery=useQuery({queryKey:["metadata"],queryFn:({signal})=>getJson<{data:Metadata}>("/api/metadata",signal,token,clear),staleTime:60000,enabled:sessionReady});
  const metadata=metadataQuery.data?.data ?? null;
  useEffect(()=>{
    if(!metadata || initialized.current)return;
    const timer=window.setTimeout(()=>{
      if(initialized.current)return;
      initialized.current=true;
      const params=new URLSearchParams(window.location.search),requested=params.get("tab");
      if(tabs.some(item=>item.id===requested))setTab(requested as ReportName);
      setFrom(params.get("from")||metadata.from||"");
      setTo(params.get("to")||metadata.to||"");
    },0);
    return()=>window.clearTimeout(timer);
  },[metadata]);
  const params=new URLSearchParams({from,to});
  if(tab==="procurement"){if(supplier)params.set("supplierId",supplier);if(noteType)params.set("noteType",noteType);}
  if(tab==="inventory-sales"&&factory)params.set("factoryId",factory);
  if(tab==="production"&&status)params.set("status",status);
  const queryString=params.toString();
  const reportQuery=useQuery({queryKey:["report",tab,queryString],queryFn:({signal})=>getJson<{data:DashboardData;meta:{generatedAt:string}}>("/api/reports/"+tab+"?"+queryString,signal,token,clear),enabled:sessionReady&&Boolean(from&&to&&from<=to)});
  const data=reportQuery.data?.data??null;
  const loading=sessionReady && (metadataQuery.isLoading || (Boolean(from&&to&&from<=to)&&reportQuery.isLoading));
  const error=!sessionReady?"Sesi aplikasi utama belum tersedia.":metadataQuery.isError?"Metadata tidak dapat dimuat. Periksa koneksi dan coba lagi.":reportQuery.isError?"Laporan tidak dapat dimuat. Coba lagi.":metadata&&!metadata.from?"Rentang data belum tersedia.":"";
  const updated=reportQuery.data?.meta.generatedAt??"";
  function refresh(){ void queryClient.invalidateQueries({queryKey:["metadata"]}); void queryClient.invalidateQueries({queryKey:["report",tab,queryString]}); }
  useEffect(()=>{
    if(!from||!to||from>to)return;
    const url=new URL(window.location.href);url.searchParams.set("tab",tab);url.searchParams.set("from",from);url.searchParams.set("to",to);window.history.replaceState(null,"",url);
  },[tab,from,to]);
  const s=data?.summary??{};
  const buyIncomplete=Number(s.incomplete??0)>0 && (tab==="overview"||tab==="procurement"||tab==="financial");
  const safeBuy=buyIncomplete?null:s.value;
  const diff=number(s.sales)!==null&&number(s.value)!==null&&number(s.expense)!==null && Number(s.salesIncomplete??0)===0 && Number(s.expenseIncomplete??0)===0 ? number(s.sales)!-number(s.value)!-number(s.expense)! : null;
  const cards:[string,string,string][] = tab==="overview"?[["Total pembelian",show(safeBuy,"rp"),"Nilai gabah dibeli"],["Total penjualan",show(s.sales,"rp"),"Nilai PK terjual"],["Volume gabah",show(buyIncomplete?null:s.weight,"kg"),"Berat pembelian"],["Rendemen",show(s.yield,"percent"),"Tertimbang berdasarkan berat"]]:tab==="procurement"?[["Volume gabah",show(buyIncomplete?null:s.weight,"kg"),"Berat gabah dibeli"],["Nilai pembelian",show(safeBuy,"rp"),"Total sesuai filter"],["Harga beli / kg",show(s.price,"rp"),"Harga tertimbang"],["Jumlah nota",show(s.notes,"count"),"Nota unik"]]:tab==="production"?[["Gabah digiling",show(s.input,"kg"),"Kloter valid dengan hasil"],["Hasil PK",show(s.output,"kg"),"Berat hasil produksi"],["Rendemen",show(s.yield,"percent"),"Tertimbang berdasarkan berat"],["Kloter selesai",show(s.batches,"count"),"Kloter valid dengan hasil"]]:tab==="inventory-sales"?[["Stok PK akhir",show(s.closing,"kg"),"Akumulasi sampai akhir periode"],["Volume terjual",show(s.sold,"kg"),"Sesuai filter pabrik"],["Total penjualan",show(s.sales,"rp"),"Nilai PK terjual"],["Harga jual / kg",show(s.saleprice,"rp"),"Harga tertimbang"]]:[["Nilai penjualan",show(s.sales,"rp"),"Tanggal penjualan"],["Nilai pembelian",show(safeBuy,"rp"),"Tanggal pembelian"],["Biaya operasional",show(s.expense,"rp"),"Tanggal biaya"],["Selisih transaksi",show(buyIncomplete?null:diff,"rp"),"Penjualan − pembelian − biaya"]];
  const supplierRows=(data?.detail??[]).map(row=>[String(row.name??"Tidak tercatat"),show(row.notes,"count"),show(row.weight,"kg"),show(row.value,"rp"),show(row.price,"rp")]);
  const stockSeries=stockChart(data?.primary??[],s.opening);
  const invalid=Boolean(from&&to&&from>to);
  return <main className="dashboard">
    <header className="header"><div><div className="eyebrow">UD UNTUNG LESTARI <span> / </span> ANALITIK</div><h1>Dashboard bisnis</h1><p>Gambaran aktivitas usaha dalam satu tempat.</p></div><div className="header-status"><span className="simulation">DATA GABUNGAN</span><span>Historis dan sintetis · pengembangan lokal</span></div></header>
    <section className="filter-bar" aria-label="Filter periode"><div className="filter-intro"><strong>Periode analisis</strong><span>{metadata?.from&&metadata.to?`Data tersedia ${dateLabel(metadata.from)} – ${dateLabel(metadata.to)}`:"Memuat rentang data"}</span></div><div className="filter-controls"><label className="field"><span>Dari tanggal</span><input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="field"><span>Sampai tanggal</span><input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><button className="button secondary" onClick={()=>{setFrom(metadata?.from??"");setTo(metadata?.to??"");setSupplier("");setNoteType("");setFactory("");setStatus("")}}>Reset</button><button className="button primary" onClick={refresh}><RefreshCw size={15}/> Refresh</button></div></section>
    <div className="meta-line"><span>Periode inklusif · dataset historis dan sintetis</span><span>Diperbarui {updated?new Intl.DateTimeFormat("id-ID",{hour:"2-digit",minute:"2-digit",second:"2-digit"}).format(new Date(updated)):"—"}</span></div>
    <nav className="tabs" aria-label="Halaman dashboard">{tabs.map(item=><button key={item.id} className={tab===item.id?"active":""} aria-current={tab===item.id?"page":undefined} onClick={()=>setTab(item.id)}>{item.label}</button>)}</nav>
    <div className="section-title"><div><span>ANALISIS BISNIS</span><h2>{tabs.find(item=>item.id===tab)?.label}</h2></div><p>{from&&to&&!invalid?dateLabel(from)+" – "+dateLabel(to):"Pilih periode yang valid"}</p></div>
    {tab==="procurement"&&<div className="context-filters"><label className="field"><span>Pemasok</span><select value={supplier} onChange={e=>setSupplier(e.target.value)}><option value="">Semua pemasok</option>{metadata?.suppliers.map(option=><option key={option.id} value={option.id}>{option.name}</option>)}</select></label><label className="field"><span>Tipe nota</span><select value={noteType} onChange={e=>setNoteType(e.target.value)}><option value="">Semua tipe</option>{metadata?.noteTypes.map(option=><option key={option}>{option}</option>)}</select></label></div>}
    {tab==="inventory-sales"&&<div className="context-filters"><label className="field"><span>Pabrik penjualan</span><select value={factory} onChange={e=>setFactory(e.target.value)}><option value="">Semua pabrik</option>{metadata?.factories.map(option=><option key={option.id} value={option.id}>{option.name}</option>)}</select></label><p>Filter pabrik hanya berlaku untuk penjualan.</p></div>}
    {tab==="production"&&<div className="context-filters"><label className="field"><span>Status kloter</span><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Semua status</option>{metadata?.statuses.map(option=><option key={option}>{option}</option>)}</select></label><p>Filter status hanya berlaku untuk panel status.</p></div>}
    {invalid?<section className="panel error" role="alert">Tanggal awal harus lebih awal atau sama dengan tanggal akhir.</section>:error?<section className="panel error" role="alert">{error} <button className="button secondary" onClick={refresh}>Coba lagi</button></section>:loading||!data?<section className="panel empty" role="status">Memuat laporan…</section>:<>
      {data.warnings.map(warning=><p className="panel error" key={warning}>{warning}</p>)}
      <div className="kpi-grid">{cards.map(([title,value,detail])=><article className="metric-card" key={title}><span>{title}</span><p className="metric-value">{value}</p><p className="muted">{detail}</p></article>)}</div>
      {tab==="overview"&&<><div className="charts-grid"><Chart title="Pembelian dan penjualan" description="Nilai transaksi per bulan" rows={combine({rows:data.primary,field:"purchase",label:"Pembelian"},{rows:data.secondary,field:"sales",label:"Penjualan"})} keys={["Pembelian","Penjualan"]} unit="rp"/><Chart title="Pemasok terbesar" description="Lima pemasok berdasarkan volume gabah" rows={series(data.detail.slice(0,5),"name",{Volume:"weight"})} keys={["Volume"]} horizontal/></div><Table title="Ringkasan pemasok" description="Jumlah nota unik tidak dapat dijumlahkan antar pemasok." columns={["Pemasok","Nota","Volume","Nilai","Harga / kg"]} rows={supplierRows}/></>}
      {tab==="procurement"&&<><div className="charts-grid"><Chart title="Volume pembelian" description="Berat gabah per bulan" rows={series(data.primary,"period",{Volume:"weight"})} keys={["Volume"]}/><Chart title="Harga beli tertimbang" description="Nilai pembelian dibagi volume" rows={series(data.primary,"period",{Harga:"price"})} keys={["Harga"]} unit="rp"/></div><div className="charts-grid"><Chart title="Volume per pemasok" description="Peringkat berdasarkan berat gabah" rows={series(data.secondary.slice(0,5),"name",{Volume:"weight"})} keys={["Volume"]} horizontal/><Table title="Rincian pemasok" description="Nota gabungan dapat muncul pada beberapa pemasok." columns={["Pemasok","Nota","Volume","Nilai","Harga / kg"]} rows={supplierRows}/></div></>}
      {tab==="production"&&<><div className="charts-grid"><Chart title="Input dan hasil produksi" description="Kloter selesai yang memiliki hasil valid" rows={series(data.primary,"period",{Input:"input",Output:"output"})} keys={["Input","Output"]}/><Chart title="Rendemen produksi" description="Rendemen tertimbang per bulan" rows={series(data.primary,"period",{Rendemen:"yield"})} keys={["Rendemen"]} unit="percent"/></div><Table title="Kloter penggilingan" description="Kloter valid, berdasarkan tanggal produksi." columns={["Kloter","Tanggal produksi","Input","Hasil PK","Rendemen"]} rows={data.detail.map(row=>[String(row.id),typeof row.date==="string"?dateLabel(row.date):"—",show(row.input,"kg"),show(row.output,"kg"),show(row.yield,"percent")])}/><Table title="Status kloter" description="Berdasarkan tanggal mulai, pengeringan dan penggilingan terpisah." columns={["Proses","Status","Kloter"]} rows={data.status.map(row=>[String(row.process),String(row.status??"Tidak tercatat"),show(row.count,"count")])}/></>}
      {tab==="inventory-sales"&&<><div className="charts-grid"><Chart title="Mutasi dan saldo stok PK" description="Saldo memasukkan mutasi sebelum periode" rows={stockSeries} keys={["Masuk","Keluar","Saldo"]}/><Chart title="Penjualan per pabrik" description="Volume PK terjual" rows={series(data.secondary,"name",{Volume:"weight"})} keys={["Volume"]} horizontal/></div><Table title="Penjualan per pabrik" description="Filter pabrik tidak memengaruhi stok." columns={["Pabrik","Volume","Nilai","Harga / kg"]} rows={data.detail.map(row=>[String(row.name),show(row.weight,"kg"),show(row.value,"rp"),show(row.price,"rp")])}/></>}
      {tab==="financial"&&<><div className="charts-grid"><Chart title="Tren transaksi dan biaya" description="Nilai per tanggal fakta masing-masing" rows={combine({rows:data.primary,field:"purchase",label:"Pembelian"},{rows:data.secondary,field:"sales",label:"Penjualan"},{rows:data.status,field:"expense",label:"Biaya"})} keys={["Pembelian","Penjualan","Biaya"]} unit="rp"/><Chart title="Biaya operasional" description="Biaya menurut jenis" rows={series(data.detail,"name",{Biaya:"value"})} keys={["Biaya"]} unit="rp" horizontal/></div><Table title="Rincian bulanan" description="Selisih transaksi bukan laba bersih." columns={["Bulan","Pembelian","Penjualan","Biaya","Selisih"]} rows={combine({rows:data.primary,field:"purchase",label:"Pembelian"},{rows:data.secondary,field:"sales",label:"Penjualan"},{rows:data.status,field:"expense",label:"Biaya"}).map(row=>[String(row.label),show(row.Pembelian,"rp"),show(row.Penjualan,"rp"),show(row.Biaya,"rp"),row.Pembelian!==null&&row.Pembelian!==undefined&&row.Penjualan!==null&&row.Penjualan!==undefined&&row.Biaya!==null&&row.Biaya!==undefined?show(Number(row.Penjualan)-Number(row.Pembelian)-Number(row.Biaya),"rp"):"—"])}/></>}
    </>}<footer>Dataset gabungan historis dan sintetis · angka tidak boleh dianggap sebagai kinerja aktual UMKM.</footer>
  </main>;
}
