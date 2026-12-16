# Frontend — UD Untung Lestari

Next.js (App Router) + TypeScript + Tailwind v4. Acuan data: `documents/API POLICIES & API CONTRACT.md` v0.2.

## Menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
# salin .env.example menjadi .env.local, lalu isi (lihat di bawah)
npm run dev            # http://localhost:3000
```

Aplikasi selalu memakai backend sungguhan (tidak ada data contoh), jadi perlu akun backend untuk masuk.

Perintah lain: `npm run lint`, `npm run build`, `npm start`.

## Konfigurasi backend

| Variabel | Fungsi |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Wajib diisi. Alamat backend tanpa `/api/v1`. |

Contoh: `http://127.0.0.1:8000` untuk backend di komputer sendiri. Origin FE harus terdaftar di `CORS_ORIGINS` backend (bawaannya `http://localhost:3000`).

Restart dev server setiap kali `.env.local` diubah.

## Alur data

Halaman → hook (`src/features/*/hooks.ts`) → `api()` (`src/lib/api/client.ts`) → `<base URL>/api/v1/...`.

Token login disimpan di `sessionStorage` (`ul.token`) dan dikirim sebagai header `Authorization: Bearer`. Jawaban 401 menghapus sesi dan mengarahkan ke `/login`.

## Struktur

- `src/app`: route. `(auth)` untuk login, `(app)` untuk halaman setelah login
- `src/app/globals.css`: token desain (warna, skala huruf, radius, bayangan)
- `src/components/ui`: komponen dasar (tombol, field, sheet, toast, badge, status kosong/error, hapus, unduh PDF)
- `src/components/layout`: AppShell (sidebar desktop, navigasi bawah ponsel), PageHeader, lembar "Catat", AuthGuard, `FormSegar`
- `src/features/{auth,dashboard,pembelian,lot,produksi,stok,penjualan,biaya,riwayat,rekomendasi,master}`
- `src/lib`: `api/` (client, endpoints, pemetaan error 422), `auth.ts` (adapter token), `format.ts` (Rupiah, kg, tanggal)
- `src/types/contract.ts`: tipe dari kontrak beserta asumsi untuk bagian yang belum ada contohnya

## Fitur

| Menu | Isi |
|---|---|
| Beranda | Ringkasan dengan pilihan periode |
| Laporan | Sematan Looker Studio |
| Rekomendasi | Prediksi rendemen, peringkat pengepul, dan penjelasan dari layanan AI (lewat backend) |
| Pembelian | Daftar, nota tunggal/gabungan, detail, ubah, hapus, nota PDF |
| Lot | Daftar dengan filter status dan cari, detail, perjalanan lot |
| Pengeringan & Giling | Kloter (catat, ubah, hapus) dan hasil produksi |
| Stok | Beras tersedia dan keluar masuk |
| Penjualan | Daftar, catat, detail, ubah, hapus, invoice dan surat jalan PDF |
| Biaya | Daftar dan catat biaya operasional |
| Riwayat | Riwayat transaksi |
| Pengepul, Pabrik | Daftar, detail, tambah, ubah, hapus |

Status di atas berdasarkan kode FE. Alur lengkap dengan backend sungguhan belum diuji menyeluruh.

## Catatan teknis

- `cacheComponents` menyimpan state halaman yang ditinggalkan, jadi setiap halaman form dibungkus `<FormSegar>`.
- Rendemen yang dihitung FE selalu diberi label "Perkiraan rendemen", karena perhitungan resmi milik backend.

## Celah kontrak (tanyakan ke BE)

1. `GET /pembelian`, `lots[]`, dan `GET /lot` tidak membawa nama pengepul. FE mencarinya dari `GET /pengepul`. Usul: tambah `pengepul_nama` dan jumlah pengepul per nota.
2. Format `error.details` 422. FE menerima `{field, message}` maupun `{loc, msg}` bawaan FastAPI.
3. Aturan nota: tunggal = tepat 1 baris, gabungan ≥ 2, pengepul ganda ditolak FE, tanggal tidak boleh di masa depan.
4. Kode lot `L-0012` hanya format tampilan dari `id`. Apakah BE punya kode lot sendiri?
5. Riwayat lot ada di dua tempat: `GET /lot/{id}` (`riwayat`) dan `GET /riwayat/lot/{id}`. FE memakai yang kedua.
6. Enum dan kapitalisasi status lot. FE menormalkan ke huruf kecil dan menampilkan status tak dikenal apa adanya.
7. `GET /stok/mutasi`: nilai `jenis_mutasi` dan `sumber` untuk penjualan. FE memakai `keluar` dan `penjualan`; untuk `hasil_produksi`, `referensi_id` dianggap id hasil produksi.
8. `GET /penjualan/{id}`: FE menganggap bentuknya seperti baris daftar ditambah `catatan`.
9. Belum ada role pengguna; semua akun aktif punya akses penuh.
