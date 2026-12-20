# UD Untung Lestari

Capstone Project Asah 2026 (Dicoding) · Tim A26-CS183

Aplikasi web untuk mencatat kegiatan penggilingan padi UD Untung Lestari. Pemilik usaha dan pekerja dapat mencatat pembelian gabah, menelusuri lot, mengelola pengeringan dan penggilingan, memantau stok padi pecah kulit (PK), serta mencatat penjualan dan biaya operasional dari ponsel atau komputer.

**Alur utama** — Pembelian gabah → Lot → Pengeringan → Penggilingan → Hasil PK → Stok → Penjualan.

## Fitur

| Menu | Kegunaan |
| --- | --- |
| Beranda | Melihat ringkasan pembelian, hasil produksi, stok, penjualan, dan kloter aktif. |
| Pembelian dan Lot | Mencatat nota tunggal atau gabungan, menelusuri asal dan status lot, dan mengunduh nota pembelian PDF. |
| Pengeringan & Giling | Membuat kloter, mengalokasikan gabah per lot, dan mencatat hasil produksi PK. |
| Stok dan Penjualan | Melihat stok dan riwayat mutasi, mencatat penjualan ke pabrik, serta mengunduh invoice dan surat jalan PDF. |
| Biaya dan Riwayat | Mencatat biaya operasional serta menelusuri transaksi berdasarkan periode dan jenis kegiatan. |
| Pengepul dan Pabrik | Mengelola kontak pemasok dan pembeli. Kontak baru juga bisa ditambahkan dari formulir transaksi. |
| Rekomendasi | Memprediksi rendemen, membandingkan biaya per kg PK antarpengepul, dan membaca penjelasan rekomendasi. Hasil ditandai **DATA SIMULASI**. |
| Laporan | Menampilkan KPI dan analisis pembelian, produksi, stok, penjualan, serta keuangan melalui dashboard tim Data Science. |

## Struktur proyek

Checkout `capstone_asah` ini berisi frontend dan backend aplikasi utama. Layanan model AI dan dashboard Data Science dikembangkan di repositori masing-masing.

| Bagian | Teknologi dan tanggung jawab | Dokumentasi |
| --- | --- | --- |
| `frontend/` | Next.js App Router, React, TypeScript, dan Tailwind CSS untuk antarmuka operasional. | [README frontend](frontend/README.md) |
| `backend/` | FastAPI, SQLAlchemy, dan PostgreSQL/Supabase untuk autentikasi, transaksi, stok, dan PDF. | [README backend](backend/README.md) |
| Layanan AI | Python, scikit-learn, dan FastAPI untuk prediksi serta peringkat. Gemini API digunakan untuk penjelasan hasil. | [Repositori Model AI](https://github.com/Batozae/model-ai-untung-lestari) |
| Dashboard Data Science | Next.js, Recharts, dan PostgreSQL untuk laporan analitik yang disematkan di aplikasi utama. | [Repositori Dashboard](https://github.com/vikinura/dashboard-ud-untung-lestari) |

## Integrasi dan sumber data

```mermaid
flowchart LR
    FE["Frontend operasional"] --> BE["FastAPI /api/v1"]
    BE --> APP["PostgreSQL · skema app"]
    BE --> AI["Layanan model AI"]
    FE -->|"Menu Laporan · iframe"| DS["Dashboard Data Science"]
    DS -->|"Validasi sesi melalui /api/v1/auth/me"| BE
    DS -->|"Akses baca"| VIEWS["Reporting views PostgreSQL"]
```

- **Operasional.** Backend mencatat transaksi dan persediaan pada skema `app`. Beranda menampilkan ringkasan operasional yang disediakan backend.
- **Rekomendasi AI.** Frontend memanggil endpoint `/api/v1/ai/*` melalui backend. Backend menggunakan `MODEL_API_URL` untuk menghubungi layanan model. Prediksi rendemen dan peringkat biaya per kg PK memakai data simulasi dan berfungsi sebagai bahan pertimbangan pembelian.
- **Laporan Data Science.** Menu Laporan membuka dashboard dalam iframe. Frontend dan dashboard bertukar pesan sesi pada origin yang diizinkan. Dashboard memvalidasi sesi melalui `/api/v1/auth/me` sebelum membaca reporting views dengan akses baca saja.

Menurut dokumentasi Data Science, dataset contoh dashboard menggabungkan **93 baris historis dan 100 baris sintetis**. Dataset pelatihan AI terpisah. Dashboard mencakup Ringkasan, Pembelian, Produksi, Stok dan Penjualan, serta Keuangan. Selisih transaksi di halaman Keuangan belum memperhitungkan seluruh komponen laba bersih.

## Menjalankan aplikasi secara lokal

Siapkan **Node.js 20.9+**, **Python 3.11+**, dan database PostgreSQL yang sudah memiliki skema serta tabel aplikasi. Untuk konfigurasi database, lihat [README backend](backend/README.md).

### 1. Jalankan backend

Dari akar repo, buka terminal pertama. Contoh berikut memakai PowerShell.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Pada Linux atau macOS, aktifkan lingkungan virtual dengan `source .venv/bin/activate` dan salin konfigurasi dengan `cp .env.example .env`.

Isi `backend/.env` sebelum memulai server.

| Variabel | Nilai yang diperlukan |
| --- | --- |
| `DATABASE_URL` | Connection string PostgreSQL yang memiliki akses ke skema `app`. |
| `JWT_SECRET` | Nilai acak privat, minimal 32 karakter. |
| `CORS_ORIGINS` | Origin frontend yang diizinkan, misalnya `http://localhost:3000`. Pisahkan beberapa origin dengan koma. |
| `MODEL_API_URL` | Alamat layanan model jika ingin mengatur koneksi Rekomendasi. |

Simpan kredensial hanya di konfigurasi lokal atau pengaturan rahasia hosting. Jika Python di Windows melaporkan zona waktu `Asia/Jakarta` tidak ditemukan, pasang `tzdata` di lingkungan virtual dengan `python -m pip install tzdata`.

```powershell
python -m uvicorn app.main:app --reload
```

Periksa [kesehatan backend](http://localhost:8000/health) dan buka [Swagger UI](http://localhost:8000/docs) untuk melihat endpoint.

### 2. Siapkan akun masuk

Gunakan akun yang sudah tersedia. Untuk membuat akun pada database pengembangan, jalankan perintah berikut dari `backend/` dengan lingkungan virtual aktif. Skrip meminta kata sandi secara interaktif.

```powershell
python -m app.scripts.create_user --username operator --full-name "Operator"
```

### 3. Jalankan frontend

Dari akar repo, buka terminal kedua.

```powershell
Set-Location frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Contoh konfigurasi lokal memakai `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`. Isi dengan alamat dasar backend tanpa `/api/v1` dan restart server frontend setelah mengubahnya. Pastikan origin yang dibuka di browser terdaftar pada `CORS_ORIGINS`. Buka [aplikasi](http://localhost:3000) dan masuk menggunakan akun yang disiapkan.

### Menjalankan layanan pendukung

- **Layanan AI.** Jika model dijalankan sendiri, ikuti langkah instalasi dan pelatihan di [repositori Model AI](https://github.com/Batozae/model-ai-untung-lestari). Bila layanan berjalan pada port 8001, isi `MODEL_API_URL=http://127.0.0.1:8001` di backend dan restart server. Kunci `GENAI_API_KEY` dikelola di lingkungan layanan AI.
- **Dashboard Data Science.** Ikuti [panduan repositori Dashboard](https://github.com/vikinura/dashboard-ud-untung-lestari) untuk menyiapkan reporting views dan koneksi database dengan role `dashboard_reader`. Untuk mencoba iframe dari localhost, konfigurasi origin di frontend dan dashboard perlu sesuai, termasuk izin embed dan tujuan pesan sesi. Dashboard juga memerlukan sesi aplikasi utama yang valid.

## Pengujian dan deployment

| Dari folder | Perintah | Kegunaan |
| --- | --- | --- |
| `frontend/` | `npm run lint` | Memeriksa kode frontend dengan ESLint. |
| `frontend/` | `npm run build` | Memeriksa dan menyiapkan build produksi. |
| `backend/` | `python -m unittest discover -s tests` | Menjalankan tes kontrak API, waktu operasional, dan formatter PDF dengan dependensi backend terpasang. |

- **Aplikasi utama.** Repo menyediakan [konfigurasi Render](render.yaml) dan [Dockerfile backend](backend/Dockerfile). Atur `NEXT_PUBLIC_API_BASE_URL` sebelum membangun frontend dan masukkan origin frontend ke `CORS_ORIGINS` backend. Di checkout ini, akar build tiap layanan adalah `frontend/` dan `backend/`.
- **Layanan AI.** Dokumentasi tim AI mencatat penggunaan Docker dan Azure Container Apps. Permintaan pertama setelah layanan tidak aktif dapat membutuhkan waktu lebih lama.
- **Dashboard Data Science.** Dashboard di-host di Vercel menurut dokumentasi tim DS. Pastikan origin iframe, izin embed, dan backend autentikasi sesuai dengan lingkungan yang digunakan.
