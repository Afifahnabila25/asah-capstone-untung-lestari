# Project specification

## Tujuan dan ruang lingkup
Dashboard historis UD Untung Lestari untuk pemilik/pegawai: monitoring pembelian gabah, produksi PK (padi pecah kulit), persediaan, penjualan dan nilai transaksi. Tim DS mengelola dashboard independen. Aplikasi utama tetap menangani CRUD dan autentikasi. Dashboard bukan aplikasi input, bukan model rekomendasi AI, bukan sistem akuntansi.

## Arsitektur
Supabase PostgreSQL schema app → SQL reporting views/query read-only → Next.js Route Handlers (server) → TanStack Query → Recharts. Satu project Vercel terpisah, satu iframe di /laporan aplikasi utama. Lima tab dalam satu aplikasi. Gunakan URL query tab dan periode agar navigasi dapat dipulihkan; tidak perlu sidebar kedua. Mode standalone juga tersedia dengan autentikasi yang sama.

Repo utama (referensi baca saja): https://github.com/AttilaJoe/capstone_asah ; frontend Next.js/React/TypeScript/Tailwind, backend FastAPI. Halaman integrasi frontend/src/app/(app)/laporan/page.tsx sudah memakai iframe Looker. Layout induk AuthGuard + AppShell. Jangan menganggap guard induk melindungi iframe.

## Kebutuhan
- Lima tab: Ringkasan, Pembelian, Produksi, Stok & Penjualan, Keuangan.
- Filter periode inklusif, reset, filter kontekstual pemasok/pabrik hanya untuk metrik yang mendukung. Default seluruh periode tersedia; tampilkan tanggal aktual data. Pilihan granularitas harian/mingguan/bulanan jika relevan.
- Mode mock fiktif terpisah dari live. Label data campuran dan cakupan data secara jelas. Jangan menyebut angka simulasi sebagai kinerja aktual.
- Loading, error + retry, empty state, last fetched timestamp, tombol refresh. Refetch saat fokus/refresh; interval 60 detik sebagai usulan, konfigurabel. Tidak menjanjikan realtime.
- Responsif di iframe 360–1440 px; akses keyboard, label chart, tabel alternatif, format id-ID, rupiah, kg/ton dan persen. Tidak ada scroll horizontal halaman.
- API read-only, autentikasi setiap request, input tervalidasi, query parameterized, timeout dan batas rentang. Tidak ada endpoint publik yang mengeluarkan data primer.

## Struktur target
src/app/{page.tsx,layout.tsx,api/}; src/components/{charts,cards,filters,layout}; src/features/{overview,procurement,production,inventory-sales,financial}; src/lib/{server,metrics,format}; src/types; tests; sql; docs. README, .env.example, AGENTS.md, lockfile. Tidak perlu microservice tambahan.

## Definisi selesai
Lima tab berjalan dengan filter konsisten; metrik sesuai kontrak; uji 20 transaksi dan periode kosong terdokumentasi; tidak ada data sensitif pada build/repo; deployment dan embedding teruji termasuk akses tidak sah, mobile, refresh, resize. Status aktual dicatat, bukan diasumsikan selesai.
