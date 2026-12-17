# Dashboard UD Untung Lestari

Dashboard analitik lima halaman untuk ringkasan, pembelian, produksi, stok dan penjualan, serta keuangan. Aplikasi memakai reporting views PostgreSQL dan menampilkan peringatan bahwa dataset menggabungkan data historis dan sintetis.

## Fitur

- Filter periode dan filter kontekstual sesuai laporan.
- Grafik Recharts, tabel, KPI, status loading, kosong, dan error.
- API server-side dengan query berparameter; akses data memerlukan Bearer token yang divalidasi lewat endpoint autentikasi aplikasi utama.
- Integrasi iframe melalui `postMessage`, pemeriksaan origin dan sumber pesan, serta token dalam memori browser.
- Koneksi PostgreSQL dengan role `dashboard_reader` dan TLS CA terverifikasi.

## Teknologi

Next.js App Router, React, TypeScript, Tailwind CSS, TanStack React Query, Recharts, Lucide React, PostgreSQL (`pg`), dan Vitest.

## Struktur utama

- `src/app/` — halaman, layout, provider, dan API routes.
- `src/components/` — dashboard live dan komponen tampilan.
- `src/lib/server/` — otorisasi, koneksi, repository, dan service database.
- `src/lib/metrics/` — format, metrik, dan validasi laporan.
- `src/types/` — tipe respons laporan.
- `sql/` — inspeksi schema, reporting views, validasi, dan petunjuknya.
- `tests/` — unit test serta fixture validasi lokal.
- `docs/` — integrasi iframe dan hasil validasi M5.

## Instalasi dan menjalankan

Gunakan versi Node.js yang mendukung Next.js 16, lalu jalankan:

```sh
npm ci
npm run dev
```

Buka `http://127.0.0.1:3000`. Endpoint laporan lokal memerlukan konfigurasi akses development yang sesuai; jangan gunakan server development untuk deployment.

## Environment

Salin `.env.example` menjadi `.env.local` dan isi hanya di mesin atau secret manager yang berwenang. Untuk koneksi database, aplikasi menerima `DATABASE_URL` atau konfigurasi host/port/database/user/password, serta salah satu `DATABASE_CA_CERT_PATH` atau `DATABASE_CA_CERT_PEM`. Gunakan akun read-only `dashboard_reader`; TLS memverifikasi CA dan hostname. Jangan commit `.env.local`, kredensial, sertifikat privat, atau data mentah.

Di Vercel, secret database dan CA disetel sebagai environment variables server-side. `DATABASE_CA_CERT_PEM` menghindari ketergantungan pada path sertifikat lokal. Jangan gunakan awalan `NEXT_PUBLIC_` untuk secret.

## Integrasi iframe

Contoh lengkap handshake dan pengiriman token aplikasi utama tersedia di [`docs/iframe-integration.tsx`](docs/iframe-integration.tsx). Sesuaikan `dashboardOrigin` dengan URL deployment yang digunakan. Parent harus memvalidasi origin serta `event.source`, membaca token `ul.token` dari `sessionStorage`, lalu mengirim token hanya setelah menerima pesan `udul:ready`. Dashboard memvalidasi token server-side pada setiap request laporan.

## Pengujian dan validasi

```sh
npm run lint
npm run typecheck
npm run test
npm run build
```

Bukti benchmark, validasi data, pemeriksaan UI, keterbatasan, dan catatan teknis M5 dipertahankan di [`docs/validation.md`](docs/validation.md). Panduan dan batasan SQL/reporting views ada di [`sql/README.md`](sql/README.md).
