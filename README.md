# Asah Capstone: UD Untung Lestari
 
Proyek capstone Asah 2026 (Dicoding) untuk UD Untung Lestari, usaha penggilingan padi skala UMKM. Repository ini menggabungkan tiga bagian proyek yang awalnya dikerjakan di repository terpisah, dengan riwayat commit masing-masing tetap utuh.
 
Pemilik usaha dan pekerja selama ini mencatat di buku manual. Aplikasi ini memusatkan pencatatan alur gabah sampai beras (pembelian dari pengepul, pengeringan, penggilingan, hasil produksi, stok, penjualan ke pabrik, dan biaya operasional), ditambah layanan AI yang membantu membandingkan pengepul mana yang paling hemat.
 
## Isi repository
 
```
.
├── model-ai/          Layanan AI: model prediksi rendemen, peringkat pengepul, penjelasan Gen AI
├── capstone-asah/     Aplikasi web
│   ├── frontend/      Next.js (App Router) + TypeScript + Tailwind
│   └── backend/       FastAPI + PostgreSQL (Supabase)
└── dashboard/         Dashboard analitik (Next.js), disematkan ke frontend lewat iframe
```
 
| Bagian | Fungsi | Teknologi | Dokumentasi |
| --- | --- | --- | --- |
| `model-ai/` | Memperkirakan rendemen gabah per pengepul, membuat peringkat biaya per kg padi pecah kulit, dan menjelaskan hasilnya dalam bahasa sehari-hari | Python, scikit-learn, FastAPI, Gemini API, Docker | [model-ai/README.md](model-ai/README.md) |
| `capstone-asah/backend/` | REST API aplikasi: login, master pengepul dan pabrik, pembelian dan lot, produksi, stok, penjualan, biaya, dashboard, dokumen PDF | FastAPI, SQLAlchemy, PostgreSQL (Supabase), JWT | [capstone-asah/backend/README.md](capstone-asah/backend/README.md) |
| `capstone-asah/frontend/` | Antarmuka web yang dipakai pemilik dan pekerja, dirancang untuk dipakai dari ponsel | Next.js, React, TypeScript, Tailwind v4 | [capstone-asah/frontend/README.md](capstone-asah/frontend/README.md) |
| `dashboard/` | Dashboard analitik: KPI, tren pembelian, produksi, stok, penjualan, dan biaya dalam lima halaman | Next.js, Recharts, PostgreSQL (role read-only), Vitest | [dashboard/README.md](dashboard/README.md) |
 
Catatan produk dan desain ada di `capstone-asah/frontend/PRODUCT.md` dan `capstone-asah/frontend/DESIGN.md`.
 
## Cara bagian-bagian ini terhubung
 
```
Frontend (Next.js)  ->  Backend (FastAPI, /api/v1)  ->  Database (Supabase PostgreSQL)
   |      ^                    |                                  ^
   |      |                    +-->  Layanan AI (model-ai)        |
   |      |                                                       |
   +--> Dashboard (iframe)  -- validasi token ke backend --       |
              +---------- query read-only ke reporting views -----+
```
 
Frontend berbicara dengan backend. Backend meneruskan permintaan fitur AI (prediksi rendemen, peringkat pengepul, penjelasan) ke layanan di `model-ai/` lewat variabel `AI_SERVICE_URL`.
 
Dashboard disematkan di frontend sebagai iframe. Frontend mengirim token login ke dashboard, dashboard memeriksa token itu ke backend (`/api/v1/auth/me`), lalu membaca data ringkasan dari reporting views di database dengan role read-only. Detail handshake ada di [dashboard/docs/INTEGRATION.md](dashboard/docs/INTEGRATION.md).
 
Semua angka dari layanan AI berasal dari data simulasi, bukan data asli UD Untung Lestari. Tampilan aplikasi wajib menandainya sebagai data simulasi.

## Model AI

Artefak model prediksi rendemen (`rendemen_model.joblib`, regresi Ridge dengan fitur pengepul dan harga beli) disimpan di Google Drive:

[rendemen_model.joblib di Google Drive](https://drive.google.com/file/d/1rD50I_TZr8MhZEXOwrV_8OAqtM3ZELAM/view?usp=drivesdk)

Akun `capstone@student.devacademy.id` memiliki akses untuk melihat dan mengunduh file tersebut.

Untuk memakainya, unduh file itu lalu letakkan di `model-ai/models/rendemen_model.joblib`. File `.joblib` tidak ikut di-commit ke repository. Model juga bisa dilatih ulang dengan `python -m src.train_final` (jalankan dari folder `model-ai`), yang menghasilkan file yang sama beserta `meta.json`. Penjelasan lengkap model, data, dan evaluasinya ada di [model-ai/README.md](model-ai/README.md).

## Menjalankan secara lokal
 
Tiap bagian dijalankan sendiri. Urutan yang disarankan: layanan AI, backend, lalu frontend.
 
**1. Layanan AI** (Python 3.11 atau lebih baru)
 
```bash
cd model-ai
python -m venv .venv
.venv\Scripts\Activate.ps1          # Windows PowerShell. Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env              # isi GENAI_API_KEY
python -m src.train_final
uvicorn api.main:app --reload --port 8001
```
 
Dokumentasi API ada di http://127.0.0.1:8001/docs.
 
**2. Backend**
 
```bash
cd capstone-asah/backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env              # isi DATABASE_URL, JWT_SECRET, AI_SERVICE_URL=http://localhost:8001
uvicorn app.main:app --reload
```
 
Dokumentasi API ada di http://localhost:8000/docs. Untuk membuat akun login:
 
```bash
python -m app.scripts.create_user --username admin --full-name "Administrator"
```
 
**3. Frontend**
 
```bash
cd capstone-asah/frontend
npm install
npm run dev                         # http://localhost:3000
```
 
Frontend perlu tahu alamat backend. Salin `.env.example` jadi `.env.local` lalu isi sesuai petunjuk di [capstone-asah/frontend/README.md](capstone-asah/frontend/README.md). Untuk backend lokal, alamatnya `http://localhost:8000`.
 
**4. Dashboard**
 
```bash
cd dashboard
npm ci
copy .env.example .env.local        # isi koneksi database (role read-only) dan alamat backend
npm run dev
```
 
Dashboard butuh akses ke database pelaporan dan hanya menampilkan data kalau dibuka dari frontend yang sudah login (token dikirim lewat iframe). Variabel dan cara menjalankannya ada di [dashboard/README.md](dashboard/README.md).
 
File `.env`, `.env.local`, sertifikat, dan token berisi rahasia dan tidak boleh di-commit.
 
## Deployment
 
- **Layanan AI**: image Docker dibangun lewat GitHub Actions dan dijalankan di Azure Container Apps. Layanan berhenti otomatis saat tidak dipakai, jadi permintaan pertama bisa memakan waktu sampai sekitar satu menit.
- **Backend dan frontend**: menurut dokumentasi dashboard, aplikasi utama dan backend berjalan di Vercel. Repository juga menyimpan `capstone-asah/render.yaml` dan `capstone-asah/backend/Dockerfile` untuk deployment lewat Render atau Docker.
- **Dashboard**: di-host di Vercel (`dashboard-ud-untung-lestari.vercel.app`). Dashboard berjalan sebagai iframe di dalam aplikasi utama, jadi alamat keduanya harus saling terdaftar di konfigurasi origin (lihat [dashboard/docs/INTEGRATION.md](dashboard/docs/INTEGRATION.md)).
 
Konfigurasi deployment di atas ditulis saat tiap bagian masih berada di repository sendiri. Setelah digabung, aplikasi tidak lagi berada di root repository, jadi sesuaikan `rootDir`, `context`, dan `working-directory` yang dipakai. Di Vercel, atur *Root Directory* tiap project ke `capstone-asah/frontend`, `capstone-asah/backend`, atau `dashboard`.
 
 
## Riwayat repository
 
Repository ini digabung dari tiga repository dengan `git subtree`, sehingga riwayat commit tetap tersimpan dan terhubung ke pembuat aslinya:
 
- `model-ai/` berasal dari https://github.com/Batozae/model-ai-untung-lestari
- `capstone-asah/` berasal dari https://github.com/AttilaJoe/capstone_asah
- `dashboard/` berasal dari https://github.com/vikinura/dashboard-ud-untung-lestari
 
