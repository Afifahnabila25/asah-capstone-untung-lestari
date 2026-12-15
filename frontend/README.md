# Frontend — UD Untung Lestari

Next.js (App Router) + TypeScript + Tailwind v4. Acuan data: `documents/API POLICIES & API CONTRACT.md` v0.2.

## Menjalankan

```bash
npm install
npm run dev            # http://localhost:3000
```

Selama backend belum siap, aplikasi memakai **data contoh** (MSW) secara default.
Masuk dengan `admin` / `password`, atau buka `/dashboard?masuk_contoh=1`.

| Variabel | Default | Fungsi |
|---|---|---|
| `NEXT_PUBLIC_API_MOCKING` | `on` | `off` = panggil backend sungguhan |
| `NEXT_PUBLIC_API_BASE_URL` | kosong | mis. `http://localhost:8000` saat mocking `off` |

Halaman tidak tahu sumber datanya: halaman → hook (`src/features/*/hooks.ts`) → `api()` (`src/lib/api/client.ts`) → `/api/v1/...`.
MSW mencegat URL yang sama (`src/mocks/handlers.ts`), jadi beralih ke BE cukup lewat env.

## Struktur

- `src/app/globals.css`: token desain (warna, skala huruf, radius, bayangan)
- `src/components/ui`: Button, Field/Input/Select/Textarea, Segmented, Sheet, Toast, Badge + `SimulationBadge`, Empty/Error/Alert/Skeleton
- `src/components/layout`: AppShell (sidebar desktop, navigasi bawah ponsel), PageHeader, lembar "Catat", AuthGuard
- `src/lib`: `api/` (client, endpoints, pemetaan error 422), `auth.ts` (adapter token, JWT/cookie TBD), `format.ts` (Rupiah, kg, tanggal)
- `src/types/contract.ts`: tipe persis dari kontrak
- `src/features/{auth,dashboard,pembelian,lot,produksi,stok,penjualan,master}`

## Sudah dibangun (tahap 1)

Login, Beranda (ringkasan + periode), Pembelian Gabah (daftar per bulan, form nota tunggal/gabungan, detail + lot terbentuk), Lot (daftar dengan filter status & cari, detail + perjalanan lot), Menu.

## Sudah dibangun (tahap 2)

Pengeringan & Giling (kloter, detail, hasil beras), Stok (beras tersedia + keluar masuk), Penjualan (daftar per bulan, form, detail).
Belum ada: edit/hapus transaksi, dokumen PDF, Biaya, Riwayat, Rekomendasi, Pengepul, Pabrik (menampilkan "sedang dibuat").

Catatan teknis: `cacheComponents` menyimpan state halaman yang ditinggalkan, jadi setiap halaman form dibungkus `<FormSegar>`.

## Celah kontrak yang ditemukan di tahap ini (tanyakan ke BE)

1. `GET /dashboard` belum punya parameter periode. FE mengirim `tanggal_mulai` & `tanggal_akhir` (konvensi `/riwayat`).
2. `total_pembelian_gabah` di dashboard: kg atau Rp? FE menampilkannya sebagai kg.
3. `GET /pembelian` dan `lots[]` hanya membawa `pengepul_id`. FE mencari nama dari `GET /pengepul`. Usul: tambah `pengepul_nama` dan jumlah pengepul per nota.
4. Format `error.details` 422. FE menerima `{field, message}` maupun `{loc, msg}` bawaan FastAPI.
5. Aturan nota: tunggal = tepat 1 baris, gabungan ≥ 2, pengepul ganda ditolak FE, tanggal tidak boleh di masa depan. Perlu dikonfirmasi.
6. Kode lot `L-0012` hanya format tampilan dari `id`. Apakah BE punya kode lot sendiri?
7. Riwayat lot ada di dua tempat: `GET /lot/{id}` (`riwayat`) dan `GET /riwayat/lot/{id}`. FE memakai yang kedua untuk timeline.
8. Enum dan kapitalisasi status lot (`DITERIMA` vs `diterima`; apakah ada `ditahan`/`dibatalkan`?). FE menormalkan ke huruf kecil dan menampilkan status tak dikenal apa adanya.
9. `GET /lot` tidak membawa nama pengepul (usul `pengepul_nama`). Apakah filter `?status=` didukung? Untuk sekarang FE menyaring di klien.
10. `GET /stok/mutasi`: nilai `jenis_mutasi` dan `sumber` untuk penjualan belum ada contohnya. FE memakai `keluar` dan `penjualan`. Untuk `hasil_produksi`, `referensi_id` dianggap id hasil produksi.
11. `GET /penjualan/{id}` belum punya contoh response. FE menganggap bentuknya seperti baris daftar ditambah `catatan`.
