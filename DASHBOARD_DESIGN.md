# Dashboard design

## Design system
Mengikuti frontend/src/app/globals.css repo utama: Inter, bg #f6f7f9, surface #ffffff, ink #111827, ink-2 #4b5563, ink-3 #6b7280, line #e5e7eb, brand #0b6e5a, brand-press #085646, brand-tint #e4f2ee, danger #b42318, warn #b54708, sim #5b3fd1 / #f1eefc. Radius card 12px, control 10px, shadow halus. Palet chart usulan #0b6e5a, #65aa8a, #a8d1bb, #64748b, #b54708. Jangan gunakan warna saja untuk status. Judul 24px, KPI 28–30px, body 14–16px. Angka tabular. Hindari gradien dan dekorasi berlebihan.

## Layout bersama
Tidak ada sidebar/header aplikasi kedua. Judul analisis, label sumber data, filter tanggal dan refresh, tab horizontal (wrap/scroll lokal pada mobile), KPI grid, chart grid, tabel detail, catatan definisi. Desktop 4 KPI sejajar, chart utama 2/3 + sekunder 1/3; tablet 2 KPI, mobile 1–2 KPI dan chart bertumpuk. Padding 16–24px, gap 16px. `min-width:0` pada grid children, chart ResponsiveContainer dengan tinggi eksplisit 260–320px; tabel boleh scroll lokal. Jangan memakai fixed canvas atau 100vh pada root embedded. Fokus keyboard, tooltip, legenda, label unit, empty state. Angka mock fiktif dan label MOCK.

## 01 Ringkasan Bisnis
KPI: total pembelian Rp, total penjualan Rp, volume gabah kg, rendemen tertimbang %. Chart grouped bar pembelian vs penjualan per periode (Rp), horizontal bar top 5 pengepul berdasarkan volume gabah (kg), tabel pemasok jumlah nota distinct, volume, harga beli tertimbang. Tidak tampilkan rendemen pemasok tanpa atribusi yang sah. Filter periode global; tidak ada filter pemasok global yang mengubah penjualan tanpa relasi.

## 02 Analisis Pembelian
KPI: volume gabah, nilai pembelian, harga beli tertimbang/kg, jumlah nota. Chart volume per waktu, harga beli tertimbang per waktu, top pemasok horizontal bar. Tabel pemasok: nota distinct, volume, nilai, harga/kg. Filter periode, pengepul, tipe nota; bila filter pemasok aktif hitung nilai/volume dari lots, bukan seluruh nota. Jumlah nota antar pemasok tidak aditif. Gabungan tanpa rincian tetap kategori khusus.

## 03 Analisis Produksi
KPI: gabah digiling pada kloter selesai dengan hasil, hasil PK, rendemen tertimbang, jumlah kloter selesai (penggilingan). Chart tren rendemen menurut tanggal produksi, input vs output per periode, status kloter pengeringan/penggilingan terpisah menurut tanggal mulai. Tabel kloter, tanggal produksi, berat input, PK, rendemen. Filter periode; filter status hanya panel status bila relevan. Jangan menggabungkan input pengeringan dan penggilingan sebagai satu volume.

## 04 Persediaan & Penjualan
KPI: stok PK akhir periode, volume terjual, total penjualan, harga jual tertimbang/kg. Chart mutasi masuk/keluar dan saldo kumulatif, penjualan per pabrik (bar), tabel penjualan per pabrik. Filter periode; pabrik hanya memengaruhi panel penjualan, bukan stok. Pabrik historis tidak tercatat: tampilkan kategori tersebut, bukan nama fiktif. Stok awal/akhir harus memasukkan mutasi sebelum periode.

## 05 Analisis Keuangan
KPI: nilai penjualan, nilai pembelian, biaya operasional, selisih transaksi. Chart tren ketiga nilai (Rp), biaya menurut jenis (bar/donut), tabel bulanan dengan selisih. Filter periode. Selisih = penjualan − pembelian − biaya; bukan laba bersih, arus kas atau HPP. Pembelian dan penjualan tidak selalu terkait periode yang sama. Jangan tampilkan margin laba sebagai fakta.

## Interaksi
Filter tanggal berlaku sesuai tanggal fakta masing-masing. Tab mempertahankan periode; filter kontekstual tidak bocor ke tab lain. Reset jelas. Tooltip menunjukkan nilai penuh dan satuan; format compact hanya label. Tabel sort, pagination bila panjang. Jangan menampilkan persentase perubahan tanpa periode pembanding yang sebanding.
