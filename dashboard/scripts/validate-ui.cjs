/* eslint-disable @typescript-eslint/no-require-imports */
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const chrome = spawn("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", [
  "--headless", "--disable-gpu", "--no-first-run", "--disable-background-networking",
  "--remote-debugging-port=9224", `--user-data-dir=${join(process.cwd(),"node_modules","m5-browser")}`,
  "about:blank",
], { stdio:"ignore" });
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function run() {
  let target;
  for(let i=0;i<50;i++){
    try {target=await (await fetch("http://127.0.0.1:9224/json/list")).json();break;} catch {await sleep(200);}
  }
  if(!target)throw new Error("Chrome debugging unavailable");
  const ws=new WebSocket(target.find(item=>item.type==="page").webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
  let next=0;let overviewRequests=0;const pending=new Map();
  ws.onmessage=event=>{const message=JSON.parse(event.data);if(message.method==="Network.requestWillBeSent"&&message.params.request.url.includes("/api/reports/overview?"))overviewRequests++;if(message.id&&pending.has(message.id)){const {resolve,reject}=pending.get(message.id);pending.delete(message.id);if(message.error)reject(new Error(message.error.message));else resolve(message.result)}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
  await call("Page.enable");await call("Runtime.enable");
  const tabs=["overview","procurement","production","inventory-sales","financial"];
  for(const width of process.argv.includes("--states-only")?[]:[1440,1280,1024,768,390]){
    await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});
    for(const tab of tabs){
      await call("Page.navigate",{url:`http://127.0.0.1:3000/?tab=${tab}&from=2020-01-01&to=2026-12-31`});
      let result;
      for(let i=0;i<100;i++){
        await sleep(300);
        const evalResult=await call("Runtime.evaluate",{expression:`(() => { const main=document.querySelector('.dashboard');if(!main)return null; const text=main.innerText; if(text.includes('Memuat laporan')||text.includes('Memuat rentang'))return null; return {overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth, error:!!document.querySelector('[role=alert]'),charts:document.querySelectorAll('.chart svg').length, tab:document.querySelector('[aria-current=page]')?.textContent, clipping:[...document.querySelectorAll('.metric-card,.panel')].some(e=>e.getBoundingClientRect().right>innerWidth+1)}; })()`,returnByValue:true});
        result=evalResult.result.value;if(result)break;
      }
      const ok=result&&!result.overflow&&!result.error&&!result.clipping&&result.charts>=1;
      console.log(`${width} ${tab} ${ok?"OK":"FAIL"} charts=${result?.charts??"?"} overflow=${result?.overflow??"?"} clipping=${result?.clipping??"?"} error=${result?.error??"?"}`);
      if(!ok)process.exitCode=1;
    }
  }
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:900,deviceScaleFactor:1,mobile:false});
  await call("Network.enable");
  await call("Network.emulateNetworkConditions",{offline:false,latency:1000,downloadThroughput:1000000,uploadThroughput:1000000});
  await call("Page.navigate",{url:"http://127.0.0.1:3000/?tab=production&from=1900-01-01&to=1900-01-31"});
  let loading=false;
  for(let i=0;i<30;i++){await sleep(100);const r=await call("Runtime.evaluate",{expression:"Boolean(document.querySelector('[role=status]'))",returnByValue:true});if(r.result.value){loading=true;break}}
  console.log("loading UI: "+(loading?"OK":"FAIL"));if(!loading)process.exitCode=1;
  await call("Network.emulateNetworkConditions",{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await call("Page.navigate",{url:"http://127.0.0.1:3000/?tab=production&from=1900-01-01&to=1900-01-31"});
  let empty=false;
  for(let i=0;i<80;i++){await sleep(300);const r=await call("Runtime.evaluate",{expression:"document.body.innerText.includes('Tidak ada data untuk periode ini.')",returnByValue:true});if(r.result.value){empty=true;break}}
  console.log("empty period UI: "+(empty?"OK":"FAIL"));if(!empty)process.exitCode=1;
  await call("Network.setBlockedURLs",{urls:["*://127.0.0.1:3000/api/*"]});
  await call("Page.navigate",{url:"http://127.0.0.1:3000/?tab=overview&from=2020-01-01&to=2026-12-31"});
  let error=false;
  for(let i=0;i<80;i++){await sleep(300);const r=await call("Runtime.evaluate",{expression:"Boolean(document.querySelector('[role=alert]'))",returnByValue:true});if(r.result.value){error=true;break}}
  console.log("network error UI: "+(error?"OK":"FAIL"));if(!error)process.exitCode=1;
  await call("Network.setBlockedURLs",{urls:[]});
  await call("Runtime.evaluate",{expression:"[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Coba lagi'))?.click()"});
  let retry=false;
  for(let i=0;i<100;i++){await sleep(300);const r=await call("Runtime.evaluate",{expression:"document.body.innerText.includes('Pembelian dan penjualan')",returnByValue:true});if(r.result.value){retry=true;break}}
  console.log("retry UI: "+(retry?"OK":"FAIL"));if(!retry)process.exitCode=1;
  const before=overviewRequests;
  await call("Runtime.evaluate",{expression:"[...document.querySelectorAll('nav button')].find(x=>x.textContent==='Pembelian')?.click()"});
  let switched=false;
  for(let i=0;i<50;i++){await sleep(200);const r=await call("Runtime.evaluate",{expression:"document.body.innerText.includes('Volume pembelian')",returnByValue:true});if(r.result.value){switched=true;break}}
  await call("Runtime.evaluate",{expression:"[...document.querySelectorAll('nav button')].find(x=>x.textContent==='Ringkasan')?.click()"});
  await sleep(700);
  const cached=switched&&overviewRequests===before;
  console.log("fresh tab cache: "+(cached?"OK":"FAIL"));if(!cached)process.exitCode=1;
  ws.close();
}
run().catch(()=>{console.log("Pengujian browser gagal.");process.exitCode=1}).finally(()=>chrome.kill());
