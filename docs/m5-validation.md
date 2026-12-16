# Validasi M5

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

Audit menemukan laporan masih menjalankan beberapa query berurutan pada satu koneksi dan latensi tiap round trip memengaruhi total. Query tersebut dipertahankan dalam transaksi read-only yang sama pada milestone ini. Tidak ada klaim peningkatan untuk semua endpoint. Pool maksimum tiga koneksi, transaksi read-only, timeout query, dan verifikasi TLS dipertahankan. Koneksi idle yang putus dibuang, sedangkan kegagalan jaringan yang dikenal dicoba ulang satu kali. Kegagalan berikutnya dikembalikan sebagai error aman.

## Validasi data

`node scripts/validate-data.cjs` membandingkan output API dengan query agregasi independen pada reporting views menggunakan rentang seluruh data yang disediakan metadata. Hasilnya sesuai untuk nilai dan berat pembelian, jumlah nota, nilai penjualan, biaya, harga beli dan jual tertimbang, input dan output produksi, rendemen, stok awal dan akhir. Filter ID pengepul valid, tipe nota, kombinasi keduanya, ID pabrik valid, dan tanggal tunggal inklusif sesuai query pembanding. Filter pabrik tidak mengubah saldo stok. Periode kosong menghasilkan hasil kosong dan rendemen NULL.

Perbandingan ini memverifikasi konsistensi API terhadap reporting views. Role dashboard_reader tidak memiliki akses langsung ke tabel operasional, sehingga rekonsiliasi independen 20 transaksi terhadap tabel sumber dan dokumentasi expected/actual/delta per sampel belum dilakukan. Rekonsiliasi tujuh indikator yang disebutkan pengguna sebelum M4 belum direproduksi oleh pengujian ini. Validasi provenance menyeluruh dan saldo awal historis tetap bergantung pada bukti sumber.

## UI

`node scripts/validate-ui.cjs` menggunakan Chrome headless pada lebar 1440, 1280, 1024, 768, dan 390 px untuk lima tab. Ke-25 kombinasi memuat grafik dan tidak mendeteksi overflow halaman, panel yang melewati sisi kanan viewport, atau error. Overflow pada kontrol paginasi tab Pembelian di 768 px ditemukan dan diperbaiki. Tabel dan tab dapat bergulir secara lokal.

`node scripts/validate-ui.cjs --states-only` memeriksa loading dengan latensi buatan, periode kosong, error jaringan, retry, dan cache saat kembali ke tab. Semua lulus pada pengujian terakhir. Pemeriksaan otomatis tidak menggantikan penilaian visual manusia untuk keterbacaan label, tooltip, zoom, aksesibilitas keyboard dan rendering iframe lintas browser.

## Batas dan tindak lanjut

- Rekonsiliasi 20 transaksi terhadap tabel sumber memerlukan akses atau bukti read-only dari pemilik data dengan cara yang disetujui. Tidak ada akses tambahan yang diberikan pada role dashboard.
- Endpoint mengembalikan struktur umum dan nama field yang belum sepenuhnya cocok dengan tipe spesifik per halaman pada kontrak M3. Granularitas harian/mingguan dan paginasi sisi server belum didukung. Tabel dipaginasi di browser.
- Verifikasi expired token, logout, origin embed, resize iframe dan third-party cookie menunggu kontrak autentikasi dan integrasi M6.
- Ketika uji browser dan validasi database dijalankan bersamaan terjadi ECONNRESET dan timeout. Setelah pemulihan, pengujian berurutan berhasil. Ketahanan dan kapasitas saat beban paralel belum dinyatakan lulus.
- Mismatch dan anomali produksi, cakupan stok awal, serta klasifikasi provenance perlu diperiksa dengan bukti sumber sebelum hasil dianggap valid secara bisnis.
