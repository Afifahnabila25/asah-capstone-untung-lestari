# Serah terima pekerjaan (per 2026-12-19)

Dokumen ini untuk agen coding atau orang yang melanjutkan. Baca juga `AGENTS.md` (aturan kerja) dan `README.md` (cara menjalankan).

## Keadaan terakhir

- Repo `AttilaJoe/capstone_asah`, branch kerja `frontend` (sinkron dengan `origin/frontend`, commit terakhir `e66d833 fix width per feature`). Branch itu sudah memuat merge `origin/main` (perbaikan filter riwayat dan validasi tanggal WIB di backend).
- Perubahan lokal yang belum di-commit: hanya `frontend/next.config.ts` (proxy `/backend`), **sengaja** tidak di-commit.
- Dev server berjalan di `http://localhost:3000`. `.env.local` memakai `NEXT_PUBLIC_API_BASE_URL=http://localhost:3000/backend`, yang diteruskan proxy ke `https://capstoneasahbackend.vercel.app`. Artinya backend yang dipakai di lokal adalah backend yang sudah live, bukan backend di laptop.
- Cadangan pekerjaan di luar repo: `untung_lestari\backup_laporan_2026-12-18\` (halaman Laporan, proxy, modul PDF nota, `misc.py.patch`).
- Ada satu stash lama: `wip frontend: mock PDF + produksi reformat + teks pembelian`. File layout PDF di dalamnya sudah dipakai lewat cadangan; sisanya belum dicek.
- `gh` belum login, jadi daftar PR dan issue belum dilihat.

## Pekerjaan yang terbuka

### Backend (menunggu keputusan atau pembuat backend)

1. **Nota pembelian, invoice, dan surat jalan masih teks polos.** Layout baru (kop berlogo, tabel, total, terbilang, tanda tangan, halaman lanjutan) sudah jadi dan lolos 10 tes, tapi diurungkan dari repo atas permintaan pengguna ("hold, lakukan nanti"). Pulihkan dari `backup_laporan_2026-12-18\`:
   - `backend\app\core\pdf_dokumen.py`, `pdf_logo.py`, `backend\tests\test_pdf_dokumen.py`
   - `misc.py.patch` (pemasangan ke tiga endpoint `/dokumen/...`; query ditambah `pembelian.catatan`, `penjualan.catatan`, `pabrik.alamat`, `pabrik.no_telepon`)
   - Rencana pengiriman yang disarankan: paket di `untung_lestari\paket_backend_nota\` (tiga file baru, patch `misc.py`, contoh tiga PDF, pesan pengantar), lalu kirim ke pembuat backend. Belum dibuat.
   - Belum pernah dicoba ke database asli. Alamat dan telepon di kop (`KOP`) sengaja kosong sampai ada data resmi.
2. **Tambahkan `tzdata` ke `backend/requirements.txt`.** Tanpa itu `app.core.time` gagal di Windows (`No time zone found 'Asia/Jakarta'`), dan mungkin juga di server.
3. **Cek ulang Riwayat setelah backend di-deploy ulang.** Sebelumnya `GET /api/v1/riwayat` mengembalikan 500 `DATABASE_ERROR`; kemungkinan sudah diperbaiki commit `6a0f017` di `main`, belum diuji dengan login.
4. **Validasi tanggal WIB.** Sebelumnya input tanggal hari ini ditolak "Tanggal tidak boleh di masa depan" antara 00.00 dan 07.00 WIB karena `date.today()` memakai UTC. Sudah diperbaiki di `main`; cek setelah deploy.
5. **Keterangan jam di setiap tanggal** (rencana dibatalkan). API hanya mengirim `YYYY-MM-DD`. Butuh backend mengirim `created_at` (ISO 8601 dengan zona waktu) di respons pembelian, penjualan, produksi, kloter, biaya, dan riwayat. Belum diputuskan.

- [ ] **Filter dan pagination Pembelian Gabah di backend.** Saat ini frontend mengambil daftar lengkap dari `GET /api/v1/pembelian`, menyaringnya menurut periode (hari ini, 7 hari terakhir, bulan ini, bulan lalu, semua, atau rentang custom dengan kedua tanggal termasuk), lalu menampilkan 5, 10, atau 15 nota per halaman. Sepakati parameter rentang tanggal, nomor dan ukuran halaman, total nota setelah filter, serta ringkasan bulanan (jumlah nota, kg, rupiah) dari seluruh nota dalam periode untuk bulan yang muncul pada halaman tersebut. Pertahankan urutan tanggal dan ID terbaru agar nota tidak terlewat atau tampil ganda saat berpindah halaman pada data yang sama. Koordinasikan perubahan kontrak dengan frontend sebelum mengubah bentuk respons endpoint.

### Laporan dan dashboard Data Science

6. **Jangan deploy dashboard ke production dulu.** Pertanyaan ke DS yang belum terjawab:
   - Mengapa dashboard butuh token JWT aplikasi (berlaku 60 menit, bisa dipakai memanggil backend)?
   - Halaman dashboard bertuliskan "DATA GABUNGAN · Historis dan sintetis · pengembangan lokal" dan "angka tidak boleh dianggap sebagai kinerja aktual", padahal panduan DS menyebut koneksi live Supabase. Apakah datanya sudah asli?
   - CSP `frame-ancestors` dashboard hanya mengizinkan `fe-capstone-three.vercel.app`, dan dashboard mengunci tujuan `postMessage` ke origin itu. Untuk tes lokal minta DS menambah `http://localhost:3000` di kedua tempat (sebaiknya lewat environment variable).
7. **Proxy untuk dashboard tidak dibuat.** Alasan: tidak membantu handshake `postMessage`, aset `/_next/...` dashboard bentrok dengan milik aplikasi, dan kode DS akan berjalan di domain yang sama sehingga bisa membaca `sessionStorage` (token) langsung. Bahas ulang bila tujuannya berbeda.
8. Kode `laporan/dashboard-frame.tsx` sudah ditinjau: token hanya dikirim ke satu origin, pesan masuk divalidasi (origin, sumber, tipe), tinggi iframe dibatasi 400 sampai 12000 px. Risiko yang tersisa ada di sisi DS (butir 6).

### Frontend

9. **Cek visual di browser** (semua diubah tanpa dilihat di layar):
   - Lebar halaman Rekomendasi, Pengeringan & Giling, dan Stok PK kini `max-w-5xl` seperti halaman daftar lain. Paragraf Rekomendasi melebar di desktop; bila terlalu panjang, batasi isi dan header bersama-sama.
   - Beranda: tombol periode selebar kartu; di ponsel tombol atas "Catat" dihapus dan tombol bawah menjadi "Tambahkan Catatan" (membuka pilihan catatan).
   - Halaman Laporan tanpa header, dashboard DS menempel penuh.
10. Opsi `full` di `PageHeader` (`components/layout/page-header.tsx`) mungkin sudah tidak dipakai; hapus bila memang tidak.

### Git dan deploy

11. **Buat PR `frontend` → `main`** di GitHub (hasil dicek di `main`). Fork deploy `McCruelz/fe_capstone_fork` (branch `frontend`) perlu di-sync manual, lalu redeploy Vercel `fe-capstone` (`fe-capstone-three.vercel.app`, Root Directory `frontend`). Jangan push atau membuat PR tanpa diminta.
12. Buang atau terapkan stash lama (lihat di atas). Jalankan `gh auth login` bila perlu melihat PR dan issue.
13. Bila situs live perlu terhubung ke backend tanpa proxy: `NEXT_PUBLIC_API_BASE_URL=https://capstoneasahbackend.vercel.app`, dan `CORS_ORIGINS` backend harus mengizinkan `https://fe-capstone-three.vercel.app` (diatur di sisi backend, belum dicek). Variabel `NEXT_PUBLIC_*` baru terbaca saat build, jadi perlu redeploy.

## Keputusan pengguna yang harus dihormati

- Commit dan PR tanpa atribusi AI.
- Alur git sederhana: kerja di `frontend/` pada branch `frontend`, tanpa branch atau remote baru tanpa diminta.
- Proxy `/backend` tetap lokal, tidak di-commit.
- Backend bukan wilayah kerja pengguna: perubahan ke sana dikirim sebagai paket atau pesan, bukan diubah langsung.
- Periode di Beranda tetap tampil walau `/dashboard` di kontrak belum punya parameter tanggal (dicatat sebagai permintaan ke backend).
- Rendemen hitungan FE selalu berlabel "Perkiraan rendemen".
- Bagian kontrak yang belum punya contoh diasumsikan eksplisit di `src/types/contract.ts` dan dilaporkan sebagai celah untuk backend (lihat "Celah kontrak" di `README.md`).

## Petunjuk teknis singkat

- Pengecekan: `npm run lint`, `npx tsc --noEmit -p .` (sebelum menjalankan, arahkan stdin ke `/dev/null` bila lewat shell agar tidak menggantung).
- Tailwind v4: editor menyarankan kelas kanonik seperti `aspect-600/379`; itu saran gaya, bukan error.
- Windows: perintah Python yang membaca stdin dapat menggantung; beri `< /dev/null` atau gunakan alat edit.
- Tampilan PDF dari backend dapat dirender dengan PyMuPDF yang dipasang ke folder sementara (`pip install --target <folder> pymupdf`); Chrome headless tidak merender PDF.
