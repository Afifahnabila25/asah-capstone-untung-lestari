# Data contract — draft untuk verifikasi database

## Sumber dan batasan
Schema app PostgreSQL berdasarkan rancangan terakhir dan notebook persiapan impor. Dataset analisis primer 135 nota; 93 lengkap untuk impor operasional + 100 sintetis = 193 nota. Dataset AI 2.000 sintetis terpisah, tidak dipakai dashboard. Notebook impor memetakan satu nota historis ke satu rantai produksi dan penjualan; seluruh lot historis selesai, pabrik tidak tercatat, rincian pemasok nota gabungan tidak tersedia. Ini asumsi rekonstruksi, bukan bukti proses aktual. Jangan mengasumsikan pola satu-ke-satu berlaku pada transaksi baru. Jumlah aktual database belum diperiksa.

## Tabel dan grain (kolom relevan)
| Tabel | Grain dan kolom |
|---|---|
| pengepul | id, nama, alamat, no_telepon, status |
| pabrik | id, nama, alamat, no_telepon |
| pembelian | id, tanggal, tipe_nota, total_berat_gabah, total_pembelian, catatan |
| lots | id, pembelian_id, pengepul_id, tanggal_masuk, berat_awal, berat_tersedia, harga_per_kg, total_harga, status |
| kloter_pengeringan | id, tanggal_mulai, status, total_berat_gabah, catatan |
| kloter_pengeringan_lots | id, kloter_pengeringan_id, lot_id, berat_digunakan |
| kloter_penggilingan | id, tanggal_mulai, status, total_berat_gabah, catatan |
| kloter_penggilingan_lots | id, kloter_penggilingan_id, lot_id, berat_digunakan |
| hasil_produksi | id, kloter_penggilingan_id, tanggal_produksi, berat_pk, catatan |
| penjualan | id, tanggal, pabrik_id, berat_pk, harga_per_kg, total_penjualan, catatan |
| biaya_operasional | id, tanggal, jenis_biaya, jumlah, keterangan |
| mutasi_stok | id, jenis_mutasi, sumber, referensi_id, jumlah, tanggal |

Verifikasi tipe, FK, constraint, status, schema, timezone dan hak akses melalui metadata read-only sebelum SQL final. Jangan akses users/audit_logs untuk analitik. Tidak perlu mengembalikan alamat, telepon atau catatan mentah.

## Grain dan formula
- Pembelian global: SUM(pembelian.total_pembelian), SUM(total_berat_gabah), COUNT DISTINCT id, harga tertimbang = nilai/volume. Filter tanggal pembelian.
- Pembelian pemasok: join lots → pembelian → pengepul; SUM(lots.total_harga), SUM(berat_awal), COUNT DISTINCT pembelian_id, harga tertimbang = nilai/volume. Filter tanggal pembelian. Rekonsiliasi jumlah lot dengan header nota; jika berbeda laporkan, jangan paksa sama.
- Produksi: agregasi bridge penggilingan per kloter dahulu; verifikasi total berat digunakan vs header. Join hasil_produksi dengan kloter selesai, satu baris per kloter setelah cek uniqueness. Rendemen = 100 × SUM(berat_pk)/SUM(input gabah) untuk pasangan valid dengan input > 0. Tanggal produksi; kloter tanpa hasil tidak masuk denominator. Jumlah kloter selesai tanpa hasil dilaporkan sebagai anomali. Jangan rata-ratakan persentase per nota. Jangan atribusikan hasil kloter campuran ke pemasok tanpa metode yang disetujui.
- Penjualan: SUM(total_penjualan), SUM(berat_pk), harga tertimbang = nilai/volume, COUNT DISTINCT id; tanggal penjualan; pabrik via FK.
- Stok PK: SUM(CASE masuk +jumlah, keluar -jumlah END) sampai tanggal akhir inklusif. Stok awal = sebelum tanggal mulai; mutasi periode = masuk/keluar dalam rentang; akhir = awal + masuk − keluar. Jangan hitung ulang mutasi dari hasil produksi dan penjualan sekaligus. Stok negatif merupakan anomali, jangan clamp. Stok gabah lots.berat_tersedia hanya snapshot kini, bukan historis.
- Biaya: SUM(jumlah) menurut tanggal dan jenis. Selisih transaksi = total penjualan − total pembelian − biaya operasional. Tidak ada klaim laba bersih/HPP/arus kas.
- Gunakan NULLIF denominator nol; UI menampilkan — untuk rasio tak terdefinisi. Nilai nol berbeda dari data tidak tersedia. Simpan presisi numeric/decimal di SQL; pembulatan hanya tampilan. Gunakan ISO date dan rentang inklusif, zona Asia/Jakarta untuk batas timestamp jika ada.

## Provenance dan simulasi
Notebook impor menggunakan `[IMPOR-HISTORIS SINT#...]` pada catatan/keterangan dan suffix ` (sintetis)` pada pemasok; mutasi stok dapat ditelusuri lewat sumber + referensi_id ke hasil_produksi/penjualan. Verifikasi tag asli di database tanpa mengekspos catatan. Jangan klasifikasikan semua baris tanpa tag sebagai primer. Usulkan kategori historis primer terverifikasi, sintetis, operasional baru, campuran, tidak diketahui. Untuk kloter gabungan gunakan kategori campuran jika provenance berbeda; jangan alokasikan output sembarang. Default tampilkan label dataset campuran; filter provenance baru boleh diaktifkan setelah cakupan semua fakta tervalidasi. Stok terfilter provenance tidak boleh disebut stok fisik jika tidak lengkap.

## Reporting views usulan
`reporting.purchase_daily`, `reporting.purchase_supplier_daily`, `reporting.production_batch`, `reporting.processing_status_daily`, `reporting.sales_factory_daily`, `reporting.stock_movement_daily`, `reporting.expense_daily`. Nama usulan, belum dibuat. Gunakan schema reporting hanya setelah persetujuan DBA; query CTE read-only sebagai alternatif. Agregasi tiap fakta secara independen sebelum join periode; hindari fanout pembelian × lots × produksi × penjualan × biaya. Jangan join tabel melalui ID yang kebetulan sama atau tanggal untuk atribusi transaksi. Tidak ada DDL/DML otomatis.

## API usulan
GET /api/metadata (rentang, filter yang diizinkan, mode/provenance); GET /api/reports/{overview|procurement|production|inventory-sales|financial}?from=YYYY-MM-DD&to=YYYY-MM-DD&granularity=month&supplierId=...&factoryId=... . Validasi filter per halaman; batasi rentang (usulan 366 hari per request, dukung seluruh data lewat agregasi aman jika lebih panjang), pagination tabel. Response `{data:{kpis,series,rows},meta:{from,to,mode,provenance,generatedAt,warnings}}`; tipe konkret per halaman, bukan any. Error 400/401/403/500 dengan pesan aman. Jangan cache respons privat secara publik. Jangan menyisipkan token atau query SQL ke response.
