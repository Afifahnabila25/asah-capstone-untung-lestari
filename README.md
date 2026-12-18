# Asah Capstone: UD Untung Lestari
 
Proyek capstone Asah 2026 (Dicoding) untuk UD Untung Lestari, usaha penggilingan padi skala UMKM. Repository ini menggabungkan dua bagian proyek yang awalnya dikerjakan di repository terpisah, dengan riwayat commit masing-masing tetap utuh.
 
Pemilik usaha dan pekerja selama ini mencatat di buku manual. Aplikasi ini memusatkan pencatatan alur gabah sampai beras (pembelian dari pengepul, pengeringan, penggilingan, hasil produksi, stok, penjualan ke pabrik, dan biaya operasional), ditambah layanan AI yang membantu membandingkan pengepul mana yang paling hemat.
 
## Isi repository
 
```
.
├── model-ai/          Layanan AI: model prediksi rendemen, peringkat pengepul, penjelasan Gen AI
└── capstone-asah/     Aplikasi web
    ├── frontend/      Next.js (App Router) + TypeScript + Tailwind
    └── backend/       FastAPI + PostgreSQL (Supabase)
```
 
| Bagian | Fungsi | Teknologi | Dokumentasi |
| --- | --- | --- | --- |
| `model-ai/` | Memperkirakan rendemen gabah per pengepul, membuat peringkat biaya per kg padi pecah kulit, dan menjelaskan hasilnya dalam bahasa sehari-hari | Python, scikit-learn, FastAPI, Gemini API, Docker | [model-ai/README.md](model-ai/README.md) |
| `capstone-asah/backend/` | REST API aplikasi: login, master pengepul dan pabrik, pembelian dan lot, produksi, stok, penjualan, biaya, dashboard, dokumen PDF | FastAPI, SQLAlchemy, PostgreSQL (Supabase), JWT | [capstone-asah/backend/README.md](capstone-asah/backend/README.md) |
| `capstone-asah/frontend/` | Antarmuka web yang dipakai pemilik dan pekerja, dirancang untuk dipakai dari ponsel | Next.js, React, TypeScript, Tailwind v4 | [capstone-asah/frontend/README.md](capstone-asah/frontend/README.md) |
 
Catatan produk dan desain ada di `capstone-asah/PRODUCT.md` dan `capstone-asah/DESIGN.md`.
 
## Cara bagian-bagian ini terhubung
 
```
Frontend (Next.js)  ->  Backend (FastAPI, /api/v1)  ->  Database (Supabase PostgreSQL)
                               |
                               +-->  Layanan AI (model-ai, endpoint /v1/...)
```
 
Frontend hanya berbicara dengan backend. Backend meneruskan permintaan fitur AI (prediksi rendemen, peringkat pengepul, penjelasan) ke layanan di `model-ai/` lewat variabel `AI_SERVICE_URL`.
 
Semua angka dari layanan AI berasal dari data simulasi, bukan data asli UD Untung Lestari. Tampilan aplikasi wajib menandainya sebagai data simulasi.
 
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
 
Secara bawaan frontend memakai data contoh (mock). Untuk memakai backend sungguhan, buat `.env.local` berisi:
 
```
NEXT_PUBLIC_API_MOCKING=off
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```
 
File `.env` dan `.env.local` berisi rahasia (password database, kunci API) dan tidak boleh di-commit.
 
## Deployment
 
- **Layanan AI**: image Docker dibangun lewat GitHub Actions dan dijalankan di Azure Container Apps. Layanan berhenti otomatis saat tidak dipakai, jadi permintaan pertama bisa memakan waktu sampai sekitar satu menit.
- **Backend dan frontend**: konfigurasi Render ada di `capstone-asah/render.yaml`. Backend juga punya Dockerfile sendiri.
 
Konfigurasi deployment di atas ditulis saat tiap bagian masih berada di repository sendiri. Kalau path-nya berubah setelah digabung, sesuaikan `rootDir`, `context`, dan `working-directory` yang dipakai.
 
 
## Riwayat repository
 
Repository ini digabung dari dua repository dengan `git subtree`, sehingga riwayat commit tetap tersimpan dan terhubung ke pembuat aslinya:
 
- `model-ai/` berasal dari https://github.com/Batozae/model-ai-untung-lestari
- `capstone-asah/` berasal dari https://github.com/AttilaJoe/capstone_asah
 
