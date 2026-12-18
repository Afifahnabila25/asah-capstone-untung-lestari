/* eslint-disable @typescript-eslint/no-require-imports */
const { loadEnvConfig } = require("@next/env");
const { readFileSync } = require("node:fs");
const { Client } = require("pg");
loadEnvConfig(".",false,{info(){},error(){}});
async function run(){
  let url;
  if(process.env.DATABASE_URL)url=new URL(process.env.DATABASE_URL);
  else {
    const {host,port,database,user,password}=process.env;
    if(!host||!port||!database||!user||!password)throw Error("CONFIG");
    url=new URL("postgresql://localhost");url.hostname=host;url.port=port;url.pathname="/"+encodeURIComponent(database);url.username=user;url.password=password;
  }
  if(/^(postgres|service_role)(\.|$)/i.test(decodeURIComponent(url.username)))throw Error("ROLE");
  for(const p of ["sslmode","sslrootcert","ssl"])url.searchParams.delete(p);
  const ca=readFileSync(process.env.DATABASE_CA_CERT_PATH,"utf8");
  const client=new Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000});
  client.on("error",()=>{});
  const get=async path=>{const r=await fetch("http://127.0.0.1:3000"+path);if(!r.ok)throw Error("API");return r.json()};
  const equal=(x,y)=> x==null&&y==null || x!=null&&y!=null&&Math.abs(Number(x)-Number(y))<1e-7*Math.max(1,Math.abs(Number(y)));
  const check=(name,ok)=>{console.log(name+": "+(ok?"OK":"FAIL"));if(!ok)process.exitCode=1};
  const meta=(await get("/api/metadata")).data;
  const from=meta.from,to=meta.to,qs="?from="+from+"&to="+to;
  const reports=[];
  for(const name of ["overview","procurement","production","inventory-sales","financial"]) reports.push(await get("/api/reports/"+name+qs));
  const [over,purchase,prod,inventory,financial]=reports;
  const supplierResult=meta.suppliers.length?await get("/api/reports/procurement?"+new URLSearchParams({from,to,supplierId:meta.suppliers[0].id})):null;
  const noteResult=meta.noteTypes.length?await get("/api/reports/procurement?"+new URLSearchParams({from,to,noteType:meta.noteTypes[0]})):null;
  const combinedResult=meta.suppliers.length&&meta.noteTypes.length?await get("/api/reports/procurement?"+new URLSearchParams({from,to,supplierId:meta.suppliers[0].id,noteType:meta.noteTypes[0]})):null;
  const factoryResult=meta.factories.length?await get("/api/reports/inventory-sales?"+new URLSearchParams({from,to,factoryId:meta.factories[0].id})):null;
  const emptyResult=await get("/api/reports/production?from=1900-01-01&to=1900-01-31");
  const dayResult=await get("/api/reports/procurement?"+new URLSearchParams({from,to:from}));
  await client.connect();
  try {
    if(!(await client.query("SELECT current_user=$1 AS ok",["dashboard_reader"])).rows[0].ok)throw Error("ROLE");
    await client.query("BEGIN READ ONLY");
    const t=(await client.query(`SELECT
      (SELECT SUM(value_rp) FROM reporting.purchase_daily WHERE purchase_date BETWEEN $1 AND $2) AS purchase,
      (SELECT SUM(weight_kg) FROM reporting.purchase_daily WHERE purchase_date BETWEEN $1 AND $2) AS weight,
      (SELECT SUM(note_count) FROM reporting.purchase_daily WHERE purchase_date BETWEEN $1 AND $2) AS notes,
      (SELECT SUM(value_rp) FROM reporting.sales_factory_daily WHERE sale_date BETWEEN $1 AND $2) AS sales,
      (SELECT SUM(weight_kg) FROM reporting.sales_factory_daily WHERE sale_date BETWEEN $1 AND $2) AS sold,
      (SELECT SUM(value_rp) FROM reporting.expense_daily WHERE expense_date BETWEEN $1 AND $2) AS expense`,[from,to])).rows[0];
    check("overview purchase",equal(over.data.summary.value,t.purchase));
    check("overview weight",equal(over.data.summary.weight,t.weight));
    check("overview sales",equal(over.data.summary.sales,t.sales));
    check("purchase notes",equal(purchase.data.summary.notes,t.notes));
    check("purchase weighted",equal(purchase.data.summary.price,Number(t.weight)?Number(t.purchase)/Number(t.weight):null));
    check("sales weighted",equal(inventory.data.summary.saleprice,Number(t.sold)?Number(t.sales)/Number(t.sold):null));
    check("financial expense",equal(financial.data.summary.expense,t.expense));
    const p=(await client.query(`SELECT SUM(header_input_kg) AS input,SUM(output_kg) AS output FROM reporting.production_batch
      WHERE production_date BETWEEN $1 AND $2 AND status='selesai' AND result_count=1 AND incomplete_result_count=0
      AND incomplete_bridge_count=0 AND header_input_kg>0 AND bridge_input_kg=header_input_kg AND output_kg IS NOT NULL`,[from,to])).rows[0];
    check("production input",equal(prod.data.summary.input,p.input));
    check("production output",equal(prod.data.summary.output,p.output));
    check("production yield",equal(prod.data.summary.yield,Number(p.input)?100*Number(p.output)/Number(p.input):null));
    const stock=(await client.query(`SELECT SUM(CASE WHEN movement_date<$1 THEN CASE movement_type WHEN 'masuk' THEN quantity_kg WHEN 'keluar' THEN -quantity_kg END ELSE 0 END) AS opening,
      SUM(CASE WHEN movement_date<=$2 THEN CASE movement_type WHEN 'masuk' THEN quantity_kg WHEN 'keluar' THEN -quantity_kg END ELSE 0 END) AS closing
      FROM reporting.stock_movement_daily WHERE movement_date<=$2`,[from,to])).rows[0];
    check("opening stock",equal(inventory.data.summary.opening,stock.opening));
    check("closing stock",equal(inventory.data.summary.closing,stock.closing));
    if(meta.suppliers.length){
      const id=meta.suppliers[0].id;const filtered=supplierResult;
      const expected=(await client.query("SELECT SUM(value_rp) AS value,SUM(weight_kg) AS weight,COUNT(DISTINCT purchase_id)::int AS notes FROM reporting.purchase_supplier_daily WHERE purchase_date BETWEEN $1 AND $2 AND supplier_id::text=$3",[from,to,id])).rows[0];
      check("supplier filter",equal(filtered.data.summary.value,expected.value)&&equal(filtered.data.summary.weight,expected.weight)&&equal(filtered.data.summary.notes,expected.notes));
    }else console.log("supplier filter: SKIP");
    if(meta.noteTypes.length){
      const note=meta.noteTypes[0];const filtered=noteResult;
      const expected=(await client.query("SELECT SUM(value_rp) AS value FROM reporting.purchase_daily WHERE purchase_date BETWEEN $1 AND $2 AND note_type::text=$3",[from,to,note])).rows[0];
      check("note type filter",equal(filtered.data.summary.value,expected.value));
    }else console.log("note type filter: SKIP");
    if(meta.suppliers.length && meta.noteTypes.length){
      const id=meta.suppliers[0].id,note=meta.noteTypes[0];
      const filtered=combinedResult;
      const expected=(await client.query("SELECT SUM(value_rp) AS value,SUM(weight_kg) AS weight,COUNT(DISTINCT purchase_id)::int AS notes FROM reporting.purchase_supplier_daily WHERE purchase_date BETWEEN $1 AND $2 AND supplier_id::text=$3 AND note_type::text=$4",[from,to,id,note])).rows[0];
      check("combined supplier and type",equal(filtered.data.summary.value,expected.value)&&equal(filtered.data.summary.weight,expected.weight)&&equal(filtered.data.summary.notes,expected.notes));
    }
    if(meta.factories.length){
      const id=meta.factories[0].id;const filtered=factoryResult;
      const expected=(await client.query("SELECT SUM(value_rp) AS value FROM reporting.sales_factory_daily WHERE sale_date BETWEEN $1 AND $2 AND factory_id::text=$3",[from,to,id])).rows[0];
      check("factory filter",equal(filtered.data.summary.sales,expected.value)&&equal(filtered.data.summary.closing,inventory.data.summary.closing));
    }else console.log("factory filter: SKIP no valid factory");
    const empty=emptyResult;
    check("empty period",empty.data.detail.length===0&&empty.data.summary.yield===null);
    const single=dayResult;
    const singleExpected=(await client.query("SELECT SUM(value_rp) AS value FROM reporting.purchase_daily WHERE purchase_date=$1::date",[from])).rows[0];
    check("inclusive single-day period",equal(single.data.summary.value,singleExpected.value));
    await client.query("ROLLBACK");
  }finally{await client.end()}
}
run().catch(error=>{console.log("Validation failed: "+(/^[A-Z0-9_]+$/.test(error.code||error.message)?error.code||error.message:"unexpected"));process.exitCode=1});
