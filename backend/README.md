# Backend — UD Untung Lestari

FastAPI + PostgreSQL Supabase. Backend mengikuti kontrak FE pada branch `frontend`; jangan mengubah FE agar menyesuaikan implementasi backend.

## Status implementasi

Tahap awal:
- [x] Struktur FastAPI dan konfigurasi environment
- [x] Koneksi PostgreSQL ke schema `app`
- [x] Health check database
- [x] Envelope respons sukses dan error sesuai FE
- [x] JWT Bearer authentication menggunakan `app.users`
- [x] CRUD master pengepul dan pabrik
- [ ] Pembelian dan pembentukan lot dalam transaksi atomik
- [ ] Pengeringan, penggilingan, dan validasi alokasi lot
- [ ] Hasil produksi, mutasi, dan stok beras
- [ ] Penjualan dengan proteksi stok tidak negatif
- [ ] Biaya, dashboard, riwayat, dokumen, dan integrasi AI
- [ ] Pengujian integrasi

## Menjalankan lokal

Gunakan Python 3.11 atau lebih baru.

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env
```

Isi `.env` dengan connection string PostgreSQL Supabase dan secret JWT acak. Jangan pernah commit `.env`, password database, atau service-role key.

Jalankan server:

```bash
uvicorn app.main:app --reload
```

- Health: http://localhost:8000/health
- Swagger: http://localhost:8000/docs
- API prefix: `/api/v1`

## Membuat akun login

```bash
python -m app.scripts.create_user --username admin --full-name "Administrator"
```

Password diminta secara interaktif. Tidak ada akun atau password default yang dibuat otomatis.

## Integrasi FE

Set variabel FE:
```env
NEXT_PUBLIC_API_MOCKING=off
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

Di Vercel, `NEXT_PUBLIC_API_BASE_URL` harus berisi URL deployment FastAPI. Variabel rahasia database dan JWT hanya disimpan di environment backend.

## Catatan database

Koneksi menetapkan `search_path=app,public`, sehingga query memakai tabel schema `app`. Schema `public` lama tidak diubah atau dihapus. RLS tetap aktif; FastAPI mengakses database dari server menggunakan kredensial PostgreSQL yang disimpan secara privat.
