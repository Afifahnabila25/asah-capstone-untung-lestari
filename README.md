# Paket konteks Codex — UD Untung Lestari

Repository ini berisi dashboard independen UD Untung Lestari dan dokumen perencanaan proyek. `AGENTS.md` memuat pedoman, sedangkan dokumen lain menjelaskan spesifikasi, desain, data, keamanan, dan milestone. Referensi aplikasi utama adalah https://github.com/AttilaJoe/capstone_asah dan diperlakukan sebagai sumber baca saja. Dashboard development menggunakan reporting views read-only, sementara autentikasi embed masih menunggu kontrak tim Full Stack.

## Prompt pertama untuk Codex

> Baca seluruh dokumen Markdown di root workspace, terutama AGENTS.md. Inspeksi workspace dan environment Node.js/npm/Git tanpa mengubah file. Ringkas arsitektur, lima halaman, aturan data, risiko autentikasi dan rencana M1. Identifikasi konflik atau informasi yang belum tersedia. Jangan mengakses Supabase, mengubah repository utama, menginstal dependency atau deploy sebelum saya menyetujui rencana. Gunakan fixture fiktif untuk pengembangan awal. Tunggu persetujuan saya.

Setelah review dan izin penggunaan AI dikonfirmasi, lanjutkan dengan: `Kerjakan M1 sesuai IMPLEMENTATION_PLAN.md saja. Laporkan hasil lint, typecheck, build dan blocker. Jangan lanjut M2 sebelum saya setujui.`

Dokumen adalah baseline yang dapat direvisi. Keputusan terbuka: metode autentikasi lintas aplikasi, schema live dan provenance, role read-only, paket hosting, URL deployment final. Jangan menganggap keputusan tersebut sudah selesai.

## Menjalankan dashboard

Jalankan `npm ci` lalu `npm run dev` untuk server development di `http://127.0.0.1:3000`. Server ini hanya untuk development lokal dan menolak host, origin, serta forwarded header yang tidak diizinkan. Dashboard menggunakan reporting views dengan role `dashboard_reader`. Dataset menggabungkan data historis dan sintetis.

Konfigurasi lokal diletakkan di `.env.local`, yang diabaikan Git. Gunakan `DATABASE_URL` atau variabel `host`, `port`, `database`, `user`, dan `password` sesuai konfigurasi lokal. Tentukan CA PEM melalui `DATABASE_CA_CERT_PEM` atau `DATABASE_CA_CERT_PATH` relatif ke root aplikasi. Nilai contoh di `.env.example` kosong.

Preview Vercel untuk M6.1 tidak memerlukan kredensial database. Endpoint metadata dan laporan menolak permintaan ketika autentikasi eksternal belum tersedia. Untuk integrasi live berikutnya, simpan `DATABASE_URL` dan `DATABASE_CA_CERT_PEM` sebagai environment variables server-side setelah autentikasi disetujui. Sertifikat PEM dapat menggunakan baris asli atau urutan literal `\\n`. Jangan gunakan variabel `NEXT_PUBLIC_` untuk kredensial. `APP_ORIGIN`, `DASHBOARD_ORIGIN`, dan `AUTH_API_BASE_URL` adalah placeholder integrasi yang masih menunggu kontrak tim Full Stack.

Pool PostgreSQL dibuat secara lazy per instance server, maksimum tiga koneksi dengan TLS dan validasi hostname. Jumlah koneksi total dapat meningkat ketika jumlah instance serverless bertambah, sehingga penggunaan pooler dan batas koneksi harus ditinjau sebelum live. Preview M6.1 tidak menguji koneksi database dari Vercel karena kredensial belum dikonfigurasi.

Pemeriksaan lokal menggunakan `npm run lint`, `npm run typecheck`, `npm run test`, dan `npm run build`. Hasil M5 dan keterbatasan rekonsiliasi tersedia di `docs/m5-validation.md`.

## Status preview M6.1

Repository privat: https://github.com/vikinura/dashboard-ud-untung-lestari

Preview Vercel: https://dashboard-ud-untung-lestari-9627ql5qi.vercel.app

Preview dilindungi Vercel Authentication. Build berhasil dan halaman mengembalikan HTTP 200 saat dibuka melalui sesi Vercel. Endpoint metadata dan laporan mengembalikan HTTP 503 saat perlindungan preview dilewati untuk pengujian. Project tidak memiliki environment variable database.

Project Vercel telah dibuat, tetapi koneksi GitHub belum selesai karena akun Vercel memerlukan GitHub Login Connection. Deployment preview dilakukan melalui CLI. Kontrak token embed, issuer, audience, kunci verifikasi, metode pengiriman, dan aturan role masih menunggu tim Full Stack.
