# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript di subfolder `frontend/`. Backend FastAPI (PostgreSQL) di base path `/api/v1` dibuat tim lain (folder `backend/` di repo yang sama). FE memakai backend sungguhan; data contoh (MSW) sudah dihapus. Acuan bentuk data: `documents/API POLICIES & API CONTRACT.md` (v0.2).

## Users

- **Pemilik usaha** UD Untung Lestari (penggilingan padi skala UMKM) dan **pekerja lapangan**. Satu akun bersama, tanpa role.
- Selama ini mencatat di buku manual. Excel pernah dicoba lalu ditinggalkan karena terasa kaku dan rumit.
- Sebagian besar input dilakukan dari ponsel di lokasi usaha (halaman jemur, gudang, area mesin), sering di luar ruangan dan dengan tangan sibuk.
- Tugas mereka: mencatat transaksi dengan cepat, mencari data lama dengan mudah, dan membaca angka (kg, Rp) tanpa salah tafsir.

## Product Purpose

Pencatatan terpusat untuk alur gabah → beras: pembelian gabah dari pengepul, pengeringan, penggilingan, hasil beras, stok, penjualan ke pabrik, dan biaya operasional. Tujuannya agar data usaha tersimpan rapi, mudah ditelusuri per lot, dan bisa dirangkum menjadi angka yang dipercaya pemilik. Rekomendasi AI (prediksi rendemen, peringkat pengepul, penjelasan teks) hanya informasi pendukung.

Produk dianggap berhasil jika pekerja mau mencatat setiap hari tanpa kembali ke buku, dan pemilik bisa menjawab "berapa stok/berapa beli/berapa jual" dari aplikasi.

## Positioning

Dibuat khusus untuk satu penggilingan dengan istilah kerjanya sendiri (lot, kloter, pengepul, pabrik, gabah, PK). Bukan ERP atau aplikasi akuntansi umum. Aplikasi mengikuti cara kerja di lapangan, sehingga pengguna tidak perlu menyesuaikan diri dengan aplikasi.

## Operating Context

- **Alur bisnis (kontrak v0.2 mengikat):** pembelian (nota tunggal atau nota gabungan multi-pengepul) menghasilkan lot → lot dialokasikan (dengan berat per lot) ke kloter pengeringan → kloter penggilingan (relasi lot–kloter many-to-many) → hasil produksi dicatat per kloter penggilingan dan menambah stok → penjualan ke pabrik mengurangi stok.
- Status lot minimal: diterima → pengeringan → penggilingan → selesai.
- Pengemasan per 50 kg. Surat jalan dipakai sesuai kebutuhan. Transaksi selesai ketika pabrik mengonfirmasi bongkar dan pembayaran masuk.
- Dokumen PDF (nota pembelian, invoice, surat jalan) dibuat BE. Ini fitur tambahan setelah alur wajib berjalan.

## Capabilities and Constraints

- Semua data lewat Backend API, dengan response `{ success, message, data }` atau `{ success, message, error: { code, details } }`. Nama field, endpoint, dan format response kontrak tidak boleh diubah FE.
- Data dianggap tersimpan hanya setelah BE membalas sukses. Total dan stok yang ditampilkan berasal dari BE; hitungan FE hanya pratinjau.
- Setiap aksi punya state loading, sukses, dan error. Isian form tetap ada jika request gagal. Error 401 mengarah ke login; 409 (mis. `INSUFFICIENT_STOCK` dengan requested/available) dan 422 (per field) ditampilkan jelas.
- Kegagalan atau lambatnya AI tidak boleh mengganggu pencatatan.
- **Masih TBD (dirancang agar mudah diganti):** metode autentikasi (JWT vs cookie), field input/output AI, relasi oven–kloter (jangan menambah field oven), basis rendemen, enum status final.
- Field di Project Plan yang belum ada di kontrak (daerah pengepul, status penjualan, filter daerah) **tidak** ditambahkan sampai kontrak diperbarui. Fitur ini dicatat sebagai celah untuk BE.

## Brand Commitments

- Nama usaha: **UD Untung Lestari**. Tidak ada logo atau aset merek yang diberikan.
- Semua label dan pesan memakai Bahasa Indonesia sehari-hari, tanpa jargon.
- Semua hasil AI wajib berlabel **DATA SIMULASI**, termasuk ketika ditampilkan ulang di halaman lain (pilihan pengguna: hanya label ini, tanpa label "indikatif").

## Evidence on Hand

- `documents/API POLICIES & API CONTRACT.md` (v0.2): kontrak acuan.
- `documents/[Asah 2026] Project Plan - A26-CS183.md`, `documents/use_case_asah_2026_a26_cs183.md`: konteks usaha dan kriteria uji.
- Tidak ada data transaksi riil, foto, testimoni, atau logo. Bila ada data contoh atau sintetis di UI (mis. daftar pengepul dari model AI), harus berlabel jelas.

## Product Principles

1. **Catat dulu, rapikan kemudian.** Form sependek mungkin. Isian yang belum diketahui tidak dipaksa dan tidak dikarang.
2. **Angka adalah produknya.** kg, Rp, dan rendemen harus terbaca sekali lihat dan selalu berasal dari backend.
3. **Bisa dipakai dengan satu tangan di bawah matahari.** Target sentuh besar, kontras tinggi, dan tidak bergantung pada hover.
4. **Lot bisa ditelusuri.** Dari mana pun, pengguna bisa sampai ke asal-usul satu lot dan perjalanan statusnya.
5. **AI selalu nomor dua.** Hasil AI berlabel, tidak memblokir transaksi, dan tidak pernah tampil seperti fakta.

## Accessibility & Inclusion

- Pengguna tidak terbiasa dengan aplikasi rumit, jadi pola UI harus familiar, berlabel teks (bukan ikon saja), dan memberi pesan error yang menjelaskan cara memperbaikinya.
- Dipakai di luar ruangan: kontras minimal WCAG AA, dan lebih tinggi untuk angka utama. Ukuran teks dasar 16px.
