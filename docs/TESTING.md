# Laporan Pengujian

## Bukti visual dari pengguna

Pengguna menyediakan lima screenshot aktual dashboard di dalam aplikasi utama. Seluruh gambar berformat PNG dengan resolusi 1920 × 1080 dan telah diperiksa secara visual saat pembaruan dokumentasi. Gambar menunjukkan KPI dan grafik terisi; ini merupakan bukti tampilan, bukan pengujian ulang API, ketepatan angka, atau seluruh alur autentikasi/logout.

| Halaman | Bukti visual | Tampilan yang terlihat |
|---|---|---|
| Ringkasan | [Screenshot](images/overview.png) | KPI, tren transaksi, pemasok terbesar |
| Pembelian | [Screenshot](images/procurement.png) | Filter, KPI, volume dan harga tertimbang |
| Produksi | [Screenshot](images/production.png) | KPI, input/output, rendemen, tabel kloter |
| Stok dan Penjualan | [Screenshot](images/inventory-sales.png) | Saldo, mutasi, penjualan per pabrik |
| Keuangan | [Screenshot](images/financial.png) | KPI, tren transaksi, biaya operasional |

Screenshot memperlihatkan bagian halaman pada posisi scroll tertentu; sebagian tabel dan judul tidak terlihat penuh. Label sumbu nilai pada grafik Ringkasan dan Keuangan tampak terpotong. Gambar tidak membuktikan seluruh konten bebas clipping atau responsivitas pada ukuran lain. Data yang terlihat merupakan gabungan historis dan sintetis; nama pemasok dan agregat transaksi juga tampak pada gambar. Tidak terlihat token, password, atau nilai konfigurasi koneksi.

## Pengujian ulang pada audit dokumentasi

Tanggal audit 17 Desember 2026 WIB. `npm run lint`, `npm run typecheck`, `npm run test`, dan `npm run build` dijalankan ulang dan lulus; Vitest melaporkan 12 test pada 5 file. Baris berlabel “terdahulu” merujuk hasil yang dicatat dalam validasi sebelumnya, bukan dijalankan ulang saat audit dokumentasi.

## Tujuan dan metode

Memeriksa build dan tipe aplikasi, perhitungan murni, validasi API terhadap reporting views, perilaku filter dan state UI, responsivitas, koneksi read-only, serta batas autentikasi. Pengujian yang membutuhkan akses sumber operasional, sesi pengguna nyata, atau observasi end-to-end tidak diasumsikan lulus.

## Ringkasan skenario

| ID | Skenario Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|
| T01 | Lint, typecheck, test, production build (audit ini) | Semua perintah selesai sukses | Lint/typecheck/build lulus; 12 test/5 file lulus | Lulus, dijalankan ulang |
| T02 | Lima halaman dashboard | Setiap tab memuat laporan | Seluruh tab dimuat dalam pengujian browser terdahulu | Lulus, terdahulu |
| T03 | KPI dan formula weighted average/rendemen/stok | Cocok dengan agregasi independen view | Nilai pembelian, penjualan, biaya, harga tertimbang, rendemen, opening dan closing stock cocok | Lulus, terdahulu |
| T04 | Filter pengepul, tipe nota, pabrik, tanggal tunggal dan periode kosong | Filter relevan; periode kosong tanpa data | Cocok dengan query pembanding; filter pabrik tidak mengubah saldo stok | Lulus, terdahulu |
| T05 | Loading, empty, error, retry dan cache | State tampil dan retry memperbarui query | Diperiksa melalui browser dengan latensi/error terkontrol | Lulus, terdahulu |
| T06 | Lima halaman pada 1440, 1280, 1024, 768, 390 px | Tidak ada overflow halaman | 25 kombinasi tanpa overflow horizontal yang terdeteksi | Lulus, terdahulu |
| T07 | Database TLS dan role read-only | TLS terverifikasi dan akses memakai dashboard_reader | Koneksi dan view telah diuji; rincian sensitif tidak dicatat | Lulus, terdahulu |
| T08 | API tanpa token dan token palsu | Tolak sebelum query data | Smoke test production memperoleh 401 untuk metadata dan laporan | Lulus, terdahulu |
| T09 | Token autentik pengguna dalam iframe production | Sesi sah memuat laporan; logout menghapus cache | Tidak diuji end-to-end dengan sesi pengguna nyata pada audit ini | Belum diuji |
| T10 | Rekonsiliasi manual 20 transaksi ke tabel sumber | Expected/actual/delta cocok per sampel | Role dashboard tidak memiliki akses tabel operasional; bukti sampel tidak tersedia | Belum dilakukan |
| T11 | Pembaruan transaksi sumber sampai tampilan dashboard | Perubahan tampil setelah refresh/invalidation | Mekanisme refresh/cache ada, perubahan data sumber end-to-end tidak diamati | Belum diuji |

## Pengujian fungsional dan filter

API menyediakan laporan Ringkasan, Pembelian, Produksi, Stok dan Penjualan, serta Keuangan. Validasi terdahulu mencakup filter supplier ID, tipe nota, kombinasi keduanya, factory ID, tanggal tunggal inklusif, periode kosong, dan filter pabrik yang tidak memengaruhi stok. Filter berlaku hanya pada fakta yang memiliki relasi valid.

## Pengujian responsivitas

Pemeriksaan browser terdahulu memakai Chrome headless pada 1440, 1280, 1024, 768, dan 390 px untuk seluruh lima halaman (25 kombinasi). Grafik termuat dan tidak ditemukan overflow halaman. Pemeriksaan visual manual, aksesibilitas, dan lintas browser belum tercatat.

## Koneksi database dan pembaruan data

Koneksi production memakai pool `pg` server-side, role `dashboard_reader`, TLS dengan CA serta verifikasi hostname, transaksi read-only, dan retry terbatas untuk kegagalan koneksi sementara. Validasi data yang tercatat membandingkan API dengan query independen pada reporting views. Pengujian sinkronisasi end-to-end setelah perubahan data sumber belum dilakukan pada audit ini.

## Autentikasi dan integrasi

Unit test memeriksa request tanpa Bearer, sesi tidak valid, dan respons identitas aktif. Smoke test production tanpa token dan dengan token palsu ditolak. Pengujian handshake menggunakan sesi iframe production, token kedaluwarsa nyata, dan logout browser end-to-end belum dilakukan dalam audit ini.

Tanggal pengujian 17 Desember 2026 WIB. Pengujian pada server development lokal dan reporting views read-only. Angka transaksi, identitas pemasok, dan kredensial tidak dicatat dalam bukti ini.

## Benchmark

Waktu dalam milidetik. Request pertama adalah request pertama untuk endpoint setelah server development dinyalakan kembali, bukan pengukuran cold database yang terkontrol. Tiga request berikutnya berurutan menggunakan koneksi yang sudah dipakai. Nilai dipengaruhi kompilasi Next.js development, TLS, jarak jaringan, dan pooler. Pengukuran sebelum dan sesudah dilakukan pada hari yang sama dan menggunakan rentang 2020-01-01 sampai 2026-12-31.

| Endpoint | Sebelum pertama | Sebelum warm, tiga nilai | Sesudah pertama | Sesudah warm, tiga nilai |
|---|---:|---|---:|---|
| metadata | 4327 | 1540, 1525, 1646 | 3674 | 848, 843, 849 |
| overview | 2677 | 1748, 2161, 1760 | 2945 | 1905, 1910, 1897 |
| procurement | 1184 | 1178, 1177, 1175 | 1275 | 1281, 1274, 1270 |
| production | 1968 | 1958, 1961, 1960 | 2136 | 1922, 1922, 1914 |
| inventory-sales | 1369 | 1367, 1366, 1393 | 1485 | 1483, 1489, 1477 |
| financial | 2103 | 2331, 2498, 2148 | 2103 | 2110, 2099, 2107 |

Query metadata digabungkan menjadi satu round trip. Cache TanStack Query disimpan di memori browser selama maksimal dua menit. Metadata dianggap segar 60 detik dan laporan 15 detik. Data yang stale diperbarui saat fokus, tombol refresh membatalkan kesegaran dan meminta ulang. HTTP tetap menggunakan no-store. Perpindahan kembali ke tab yang masih segar diuji tanpa request laporan tambahan. Waktu API di atas tidak mencakup manfaat cache browser dan bukan jaminan performa produksi.

Audit performa terdahulu menemukan beberapa query berurutan pada satu koneksi, sehingga round trip memengaruhi waktu respons. Pool maksimum tiga koneksi, transaksi read-only, timeout query, dan verifikasi TLS dipertahankan. Koneksi idle yang putus dibuang; kegagalan jaringan sementara dicoba ulang satu kali.

## Validasi data

`node scripts/validate-data.cjs` membandingkan output API dengan query agregasi independen pada reporting views menggunakan rentang seluruh data yang disediakan metadata. Hasilnya sesuai untuk nilai dan berat pembelian, jumlah nota, nilai penjualan, biaya, harga beli dan jual tertimbang, input dan output produksi, rendemen, stok awal dan akhir. Filter ID pengepul valid, tipe nota, kombinasi keduanya, ID pabrik valid, dan tanggal tunggal inklusif sesuai query pembanding. Filter pabrik tidak mengubah saldo stok. Periode kosong menghasilkan hasil kosong dan rendemen NULL.

Perbandingan ini memverifikasi konsistensi API terhadap reporting views. Role dashboard_reader tidak memiliki akses langsung ke tabel operasional, sehingga rekonsiliasi independen 20 transaksi terhadap tabel sumber dan dokumentasi expected/actual/delta per sampel belum dilakukan. Validasi provenance menyeluruh dan cakupan saldo awal historis masih memerlukan bukti sumber.

## UI

`node scripts/validate-ui.cjs` menggunakan Chrome headless pada lebar 1440, 1280, 1024, 768, dan 390 px untuk lima tab. Ke-25 kombinasi memuat grafik dan tidak mendeteksi overflow halaman, panel yang melewati sisi kanan viewport, atau error. Overflow pada kontrol paginasi tab Pembelian di 768 px ditemukan dan diperbaiki. Tabel dan tab dapat bergulir secara lokal.

`node scripts/validate-ui.cjs --states-only` memeriksa loading dengan latensi buatan, periode kosong, error jaringan, retry, dan cache saat kembali ke tab. Semua lulus pada pengujian terakhir. Pemeriksaan otomatis tidak menggantikan penilaian visual manusia untuk keterbacaan label, tooltip, zoom, aksesibilitas keyboard dan rendering iframe lintas browser.

## Batas dan tindak lanjut

- Rekonsiliasi 20 transaksi terhadap tabel sumber memerlukan akses atau bukti read-only dari pemilik data dengan cara yang disetujui. Tidak ada akses tambahan yang diberikan pada role dashboard.
- Granularitas harian/mingguan dan paginasi sisi server belum didukung; tabel dipaginasi di browser.
- Smoke test production pada deployment akhir memeriksa halaman dan penolakan API tanpa token serta bearer palsu. Unit test mencakup otorisasi berhasil dan gagal. Sesi iframe production dengan token pengguna, logout end-to-end, dan token kedaluwarsa nyata belum diuji melalui browser.
- Ketika uji browser dan validasi database dijalankan bersamaan terjadi ECONNRESET dan timeout. Setelah pemulihan, pengujian berurutan berhasil. Ketahanan dan kapasitas saat beban paralel belum dinyatakan lulus.
- Mismatch dan anomali produksi, cakupan stok awal, serta klasifikasi provenance perlu diperiksa dengan bukti sumber sebelum hasil dianggap valid secara bisnis.
