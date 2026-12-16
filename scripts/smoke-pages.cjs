/* eslint-disable @typescript-eslint/no-require-imports */
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const pages = [
  ["overview", "Pembelian dan penjualan"],
  ["procurement", "Volume pembelian"],
  ["production", "Input dan hasil produksi"],
  ["inventory-sales", "Mutasi dan saldo stok PK"],
  ["financial", "Tren transaksi dan biaya"],
];
for (const [tab, title] of pages) {
  const url = `http://127.0.0.1:3000/?tab=${tab}&from=2020-01-01&to=2026-12-31`;
  const result = spawnSync(chrome, [
    "--headless", "--disable-gpu", "--no-first-run", "--disable-background-networking",
    "--virtual-time-budget=20000", "--dump-dom",
    `--user-data-dir=${join(process.cwd(), "node_modules", "smoke-browser")}`, url,
  ], { encoding: "utf8", timeout: 60000, maxBuffer: 20 * 1024 * 1024 });
  const ok = result.status === 0 && result.stdout.includes(title) &&
    !result.stdout.includes("Laporan tidak dapat dimuat");
  console.log(`${tab}: ${ok ? "OK" : "GAGAL"}`);
  if (!ok) process.exitCode = 1;
}
