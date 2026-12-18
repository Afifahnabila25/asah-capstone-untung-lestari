# Dashboard UD Untung Lestari

Dashboard analitik untuk mendukung digitalisasi pencatatan operasional penggilingan padi UD Untung Lestari. Proyek ini dikembangkan sebagai bagian dari Capstone Project Asah 2026 oleh tim A26-CS183.

### Ringkasan

KPI usaha, tren pembelian dan penjualan, serta ringkasan pemasok dalam aplikasi utama.

![Dashboard Ringkasan](docs/images/overview.png)

<details>
<summary>Pembelian — volume dan harga beli tertimbang</summary>

Analisis pembelian dengan filter pemasok dan tipe nota.

![Dashboard Pembelian](docs/images/procurement.png)

</details>

<details>
<summary>Produksi — input, hasil, dan rendemen</summary>

Perbandingan input dan output produksi serta rincian kloter penggilingan.

![Dashboard Produksi](docs/images/production.png)

</details>

<details>
<summary>Stok dan Penjualan — mutasi stok dan penjualan per pabrik</summary>

Saldo persediaan PK dan analisis penjualan dengan filter pabrik.

![Dashboard Stok dan Penjualan](docs/images/inventory-sales.png)

</details>

<details>
<summary>Keuangan — transaksi dan biaya operasional</summary>

Tren pembelian, penjualan, biaya, dan selisih transaksi yang bukan laba bersih.

![Dashboard Keuangan](docs/images/financial.png)

</details>

Screenshot disediakan pengguna dari dashboard dalam aplikasi utama. Angka berasal dari dataset gabungan historis dan sintetis, sehingga tidak mewakili penuh kinerja aktual UMKM.

## Tujuan

Menyajikan indikator pembelian, produksi, persediaan, penjualan, dan biaya dalam satu antarmuka yang dapat disematkan pada aplikasi utama.

## Preview dashboard

[Buka dashboard production](https://dashboard-ud-untung-lestari.vercel.app). Data laporan memerlukan sesi aplikasi utama yang valid.

## Fitur utama

- Lima halaman analisis dengan KPI, grafik, tabel, filter periode, dan filter kontekstual.
- API server-side dengan query terparameterisasi ke reporting views PostgreSQL.
- State loading, kosong, error, dan retry.
- TanStack React Query: metadata segar 60 detik, laporan 15 detik; refresh manual meminta data baru dan logout membersihkan cache. Dashboard bukan sistem real-time.
- Integrasi iframe dengan validasi origin, sumber pesan, nonce, dan token Bearer.

## Teknologi

| Area | Teknologi |
|---|---|
| Aplikasi | Next.js App Router, React, TypeScript |
| UI dan grafik | Tailwind CSS, Recharts, Lucide React |
| Data | PostgreSQL pada Supabase, driver `pg`, role read-only `dashboard_reader` |
| Pengujian dan hosting | Vitest, ESLint, TypeScript, Vercel |

## Arsitektur sistem

```mermaid
flowchart LR
  Main["Aplikasi utama"] -->|"postMessage: token"| Frame["Dashboard iframe"]
  Frame -->|"Bearer token"| API["Next.js API routes"]
  API -->|"GET auth/me"| Auth["Backend autentikasi"]
  API --> Service["Service dan repository"]
  Service -->|"TLS, read-only"| Views["Reporting views PostgreSQL / Supabase"]
  API -->|"JSON, no-store"| Frame
```

## Sumber dan pengolahan data

Dashboard menggunakan 93 baris historis dan 100 baris sintetis (193 baris gabungan) melalui sembilan reporting views. Data sintetis dipakai untuk demonstrasi dan pengujian; agregatnya tidak menggambarkan secara penuh kinerja aktual UMKM. Dataset pelatihan model AI terpisah dan bukan sumber dashboard.

Harga beli/jual dihitung tertimbang dari nilai dibagi berat. Rendemen memakai total output dibagi total input batch valid. Saldo stok awal memperhitungkan mutasi sebelum awal periode. Filter hanya diterapkan pada fakta dengan relasi valid. Selisih penjualan, pembelian, dan biaya bukan laba bersih.

Koneksi database hanya dari server dengan role `dashboard_reader`, CA certificate, dan verifikasi TLS/hostname. API memakai `Cache-Control: private, no-store`; cache aplikasi berada di browser.

## Halaman dashboard

| Halaman | Isi |
|---|---|
| Ringkasan | KPI usaha, tren transaksi, ringkasan pengepul |
| Pembelian | Nilai/volume, harga tertimbang, filter pengepul dan tipe nota |
| Produksi | Input, hasil, rendemen, batch, status proses |
| Stok dan Penjualan | Mutasi/saldo stok, penjualan, filter pabrik |
| Keuangan | Pembelian, penjualan, biaya, selisih transaksi |

## Struktur repository

- `src/app/` — layout, halaman, provider, API routes.
- `src/components/` — komponen dashboard.
- `src/lib/server/` — otorisasi, koneksi, service, repository.
- `src/lib/metrics/`, `src/lib/format/` — perhitungan dan format.
- `src/types/` — tipe laporan.
- `sql/` — inspeksi schema, reporting views, validasi agregat.
- `tests/`, `scripts/` — unit test, fixture, alat validasi.
- `docs/` — [integrasi](docs/INTEGRATION.md), [pengujian](docs/TESTING.md), dan [contoh iframe](docs/iframe-integration.tsx).

## Instalasi dan konfigurasi lokal

Gunakan Node.js yang mendukung Next.js 16.

```sh
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Isi `.env.local` dengan konfigurasi lokal. Database menerima `DATABASE_URL` atau komponen host/port/database/user/password, serta CA melalui `DATABASE_CA_CERT_PATH` atau `DATABASE_CA_CERT_PEM`. Gunakan role `dashboard_reader`. Untuk akses live lokal, `DASHBOARD_LOCAL_LIVE=1` hanya boleh di development. Jangan commit `.env.local`, sertifikat, token, atau password.

Di Vercel, `DATABASE_URL` dan `DATABASE_CA_CERT_PEM` disetel sebagai secret server-side. Jangan gunakan awalan `NEXT_PUBLIC_` untuk secret.

## Integrasi aplikasi utama

Origin aplikasi utama adalah `https://fe-capstone-three.vercel.app`. Parent mengirim token `ul.token` setelah menerima `udul:ready`. Dashboard memvalidasi origin, `event.source`, nonce, lalu token Bearer melalui backend `/api/v1/auth/me` pada setiap request sebelum query database. Logout atau respons 401 membersihkan token dan cache. Lihat [panduan iframe](docs/INTEGRATION.md).

## Hasil pengujian

Pemeriksaan ulang dan hasil terdahulu dibedakan dalam [laporan pengujian](docs/TESTING.md). Jalankan `npm run lint`, `npm run typecheck`, `npm run test`, dan `npm run build`.

## Deployment

Dashboard production di-host pada [Vercel](https://dashboard-ud-untung-lestari.vercel.app). Endpoint laporan mensyaratkan sesi aplikasi utama; secret database tidak dikirim ke client.

## Dokumentasi pendukung

[Panduan integrasi](docs/INTEGRATION.md) · [Laporan pengujian](docs/TESTING.md) · [Petunjuk SQL](sql/README.md) · [Contoh iframe](docs/iframe-integration.tsx)

## Kontributor

Tim A26-CS183 — Capstone Project Asah 2026.
