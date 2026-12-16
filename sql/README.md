# Proposal arsitektur pelaporan

Dokumen dan SQL ini merupakan rancangan berdasarkan DATA_CONTRACT.md. Tidak ada akses ke database aktual. Eksekusi DDL memerlukan persetujuan DBA dan pengujian pada database uji. Tidak ada GRANT, perubahan RLS, atau perubahan tabel operasional dalam proposal.

## Urutan peninjauan dan eksekusi

1. Tinjau skema, hak akses, tipe tanggal, timezone, FK, constraint, nilai status dan jenis mutasi dengan `01_schema_inspection.sql` serta pemeriksaan kategori agregat pada lingkungan yang diizinkan.
2. Konfirmasi izin schema `reporting`, keamanan view dan role read-only. PostgreSQL views dapat menggunakan hak pemilik dan dapat memengaruhi penerapan RLS. DBA harus meninjau pengaturan security invoker/owner sesuai versi PostgreSQL dan model keamanan sebelum membuat view.
3. DBA menyiapkan schema `reporting` pada database uji dan meninjau `02_reporting_views.sql`. Jalankan hanya setelah persetujuan. Status selesai dan pemetaan masuk/keluar belum diketahui, sehingga tidak ada pemetaan literal dalam view.
4. Jalankan `03_validate_aggregates.sql` pada lingkungan yang diizinkan. Evaluasi mismatch, orphan, hasil produksi ganda, nilai NULL, dan kategori yang belum dikenal sebelum memakai metrik. Jangan ekspor catatan atau identitas transaksi.
5. Verifikasi tanggal dan timezone dengan fixture batas hari. Cast `::date` aman untuk kolom date. Jika kolom bertipe timestamp, adaptasi terlebih dahulu sesuai tipe dan Asia/Jakarta. Pada timestamptz gunakan `(kolom AT TIME ZONE 'Asia/Jakarta')::date`. Untuk timestamp tanpa zona, konfirmasi zona asal.
6. Query laporan harus menjalankan agregasi setiap fakta secara independen sebelum menggabungkan seri periode, menggunakan parameter terikat. Tidak ada integrasi API live pada milestone ini.

## Grain dan sumber

| View | Grain | Sumber dan tujuan |
|---|---|---|
| purchase_daily | tanggal pembelian, tipe nota | Header pembelian. Hitung nilai, berat, dan jumlah nota global. |
| purchase_supplier_daily | tanggal, tipe nota, nota, pengepul | Lot diagregasi per nota dan pengepul. ID nota dipertahankan agar COUNT DISTINCT pada rentang benar. Nota tanpa lot tidak tersedia di view ini. |
| production_batch | kloter penggilingan | Agregasi bridge dan hasil masing-masing sebelum join. Termasuk status, tanggal mulai, tanggal hasil, berat header, berat bridge, jumlah hasil dan anomali. |
| processing_status_daily | proses, tanggal mulai, status | Pengeringan dan penggilingan dipisahkan menggunakan UNION ALL. |
| sales_factory_daily | tanggal penjualan, pabrik | Nilai dan berat dari penjualan, dengan pabrik nullable. |
| stock_movement_daily | tanggal mutasi, jenis mutasi | Jumlah mentah berdasarkan jenis. Jenis yang tidak terpetakan menghalangi perhitungan saldo yang andal. |
| expense_daily | tanggal biaya, jenis biaya | Nilai biaya. |
| supplier_reference | satu pengepul | ID, nama, status. |
| factory_reference | satu pabrik | ID dan nama. |

purchase_daily dan sales_factory_daily memiliki count aditif karena setiap nota dan penjualan memiliki satu tanggal dan satu kategori pada grain masing-masing. purchase_supplier_daily memerlukan COUNT(DISTINCT purchase_id) pada rentang akhir. Pengelompokan pemasok memerlukan kategori ID NULL untuk lot yang tidak diketahui. Nota gabungan tanpa rincian lot tidak dapat direkonstruksi dari view supplier. Gunakan kategori terpisah dengan rekonsiliasi header, tanpa mengalokasikan berat atau nilai arbitrer.

## Formula dan kebijakan data

- Pembelian global dan berdasarkan tipe nota memakai total header dari purchase_daily. Saat filter pemasok aktif gunakan total lot dari purchase_supplier_daily. Harga tertimbang adalah total nilai dibagi NULLIF(total berat, 0). Hasil NULL jika nilai atau berat tidak lengkap. Jangan memaksa selisih lot dan header menjadi nol.
- Total nota pemasok dihitung COUNT DISTINCT purchase_id setelah filter tanggal, tipe nota, dan pemasok. Jumlah nota antar pemasok tidak aditif. Untuk total nota tanpa filter pemasok gunakan SUM(note_count) dari header.
- Produksi memakai status selesai yang telah diverifikasi, result_count = 1, hasil dan tanggal hasil lengkap, input positif, dan input bridge lengkap yang direkonsiliasi dengan header. Pilihan input resmi hanya disahkan setelah mismatch diselesaikan. Rumus 100 × SUM(output) / NULLIF(SUM(input), 0). Hitung jumlah hasil nol dan ganda secara terpisah.
- Kloter selesai tanpa hasil tidak memiliki tanggal produksi. Jumlah anomali berdasarkan tanggal mulai dengan label yang jelas, atau tampilkan total tanpa filter tanggal produksi. Jangan diam-diam menerapkan tanggal mulai sebagai tanggal produksi.
- Penjualan memakai total nilai penjualan / NULLIF(total berat PK, 0). ID pabrik NULL diberi label Pabrik tidak tercatat. FK orphan dilaporkan secara terpisah.
- Stok awal menjumlahkan mutasi sebelum tanggal mulai. Masuk dan keluar dalam rentang inklusif, saldo akhir = awal + masuk − keluar. Sumber mutasi harus divalidasi sebagai mutasi PK dan cakupan saldo awal harus dipastikan. Jenis tidak dikenal, NULL, unit, saldo awal hilang, atau sumber yang tidak dapat dibedakan menyebabkan saldo tidak tersedia sampai ditangani. Stok negatif tetap dilaporkan.
- Selisih transaksi adalah penjualan − pembelian − biaya. Setiap fakta dikelompokkan menurut tanggal masing-masing sebelum digabungkan pada periode. Nilai tersebut tidak merepresentasikan laba bersih, HPP, atau arus kas.
- NULL dan ketidaklengkapan tidak disamakan dengan nol. Untuk periode tanpa baris, respons dapat menyatakan nol hanya jika cakupan sumber telah dipastikan lengkap. Gunakan peringatan dan NULL jika cakupan belum diketahui. Numeric database dipertahankan sebagai decimal hingga format tampilan.

## Audit kebutuhan lima halaman

| Halaman dan elemen | Sumber dan aturan filter |
|---|---|
| Ringkasan KPI pembelian, penjualan, volume, rendemen | purchase_daily, sales_factory_daily, production_batch. Tanggal fakta masing-masing. |
| Ringkasan grafik transaksi dan top pengepul, tabel nota/volume/harga | purchase_daily dan sales_factory_daily diagregasi terpisah per periode, purchase_supplier_daily untuk ranking dan tabel. |
| Pembelian KPI, grafik volume dan harga, ranking, tabel | purchase_daily untuk global, purchase_supplier_daily saat filter pengepul atau rincian. Filter tipe nota pada kedua sumber. |
| Produksi KPI, tren rendemen, input/output, tabel kloter | production_batch menurut tanggal produksi yang valid. Kloter tanpa hasil dilaporkan terpisah menurut tanggal mulai. |
| Produksi status pengeringan/penggilingan | processing_status_daily menurut tanggal mulai, filter status hanya panel ini. Panel belum ada di UI M2. |
| Stok dan penjualan KPI, mutasi/saldo, grafik/tabel pabrik | stock_movement_daily hingga akhir periode, sales_factory_daily menurut tanggal. Filter pabrik hanya penjualan. |
| Keuangan KPI, tren, biaya, tabel bulanan | purchase_daily, sales_factory_daily, expense_daily, diagregasi independen per bulan. |
| Filter dan rentang | supplier_reference, factory_reference, tipe nota dari pembelian, rentang tanggal fakta yang tersedia. Status berasal dari processing_status_daily. |

## Filter dan provenance

Rentang ISO inklusif berlaku pada tanggal fakta masing-masing. Parameter `supplierId` dan `noteType` berlaku pada pembelian saja, `factoryId` pada penjualan di tab stok dan penjualan, dan `status` hanya pada panel status produksi. Tolak kombinasi yang tidak didukung. Tidak ada atribusi produksi atau penjualan kepada pengepul.

Kolom provenance eksplisit tidak tercantum dalam schema draft. Tag notebook pada catatan dan suffix nama belum diverifikasi dan tidak mencakup semua fakta. Baris tanpa tag tidak otomatis primer. Kategori awal adalah unknown atau mixed sesuai informasi yang telah diverifikasi, dengan filter provenance dinonaktifkan. Tag tidak boleh dikembalikan ke UI atau log.

## Kontrak API usulan

`GET /api/metadata` menyediakan rentang, daftar filter yang diizinkan, mode, provenance dan peringatan. `GET /api/reports/{overview|procurement|production|inventory-sales|financial}` menerima `from`, `to`, `granularity=day|week|month`, `page` dan `pageSize`. Procurement menerima `supplierId` dan `noteType`, inventory-sales menerima `factoryId`, production menerima `status` untuk panel status. Rentang wajib valid dan inklusif. Batas 366 hari merupakan usulan, dengan jalur agregasi aman tersendiri untuk seluruh periode yang lebih panjang.

Respons laporan berbentuk `{data:{kpis,series,rows},meta:{from,to,mode,provenance,generatedAt,warnings,page,pageSize,totalRows}}`. Tipe rinci berada di `src/types/reports.ts`. Decimal dikirim sebagai string untuk mempertahankan presisi dan dikonversi dengan aman di lapisan tampilan. Metadata dapat membatasi paginasi pada tabel. `400` untuk parameter tidak valid, `401` untuk autentikasi, `403` untuk otorisasi, dan `500` untuk kegagalan server. Bentuk kesalahan `{error:{code,message,requestId?}}` tidak mengungkap SQL, token, kredensial, atau PII. Gunakan no-store, autentikasi dan otorisasi setiap request, parameterisasi dan timeout pada implementasi mendatang.

## Temuan pada mock M2

Mock mengagregasi lot untuk angka global alih-alih memakai header nota, memakai bulan tetap Januari–Juni, menyederhanakan produksi sebagai satu tanggal dan satu hasil, dan tidak menyediakan status proses. Selain itu input dan output mock tidak direkonsiliasi terhadap bridge. Fixture berguna untuk UI, namun bukan validasi schema atau API live. Penyelarasan adapter UI dengan kontrak ini belum dilaksanakan.
