-- PROPOSAL DDL. Tidak dieksekusi otomatis. Prasyarat dalam sql/README.md.
-- Schema reporting harus disediakan oleh DBA setelah persetujuan.

CREATE OR REPLACE VIEW reporting.purchase_daily AS
SELECT p.tanggal::date AS purchase_date, p.tipe_nota AS note_type,
       COUNT(*) AS note_count,
       SUM(p.total_berat_gabah) AS weight_kg,
       SUM(p.total_pembelian) AS value_rp,
       COUNT(*) FILTER (WHERE p.total_berat_gabah IS NULL OR p.total_pembelian IS NULL) AS incomplete_count
FROM app.pembelian p
GROUP BY p.tanggal::date, p.tipe_nota;

-- Satu baris per nota dan pemasok agar COUNT DISTINCT tetap benar
-- saat beberapa hari, tipe nota, atau pemasok digabungkan.
CREATE OR REPLACE VIEW reporting.purchase_supplier_daily AS
SELECT p.tanggal::date AS purchase_date, p.tipe_nota AS note_type,
       p.id AS purchase_id, l.pengepul_id AS supplier_id,
       s.nama AS supplier_name,
       SUM(l.berat_awal) AS weight_kg, SUM(l.total_harga) AS value_rp,
       COUNT(*) FILTER (WHERE l.berat_awal IS NULL OR l.total_harga IS NULL) AS incomplete_lot_count
FROM app.pembelian p
JOIN app.lots l ON l.pembelian_id = p.id
LEFT JOIN app.pengepul s ON s.id = l.pengepul_id
GROUP BY p.tanggal::date, p.tipe_nota, p.id, l.pengepul_id, s.nama;

-- Agregasi masing-masing sumber sebelum join mencegah fanout.
-- Hasil ganda ditandai dan dikecualikan dari metrik sampai aturan disepakati.
CREATE OR REPLACE VIEW reporting.production_batch AS
WITH bridge AS (
  SELECT kloter_penggilingan_id, SUM(berat_digunakan) AS bridge_input_kg,
         COUNT(*) FILTER (WHERE berat_digunakan IS NULL) AS incomplete_bridge_count
  FROM app.kloter_penggilingan_lots GROUP BY kloter_penggilingan_id
), result AS (
  SELECT kloter_penggilingan_id, COUNT(*) AS result_count,
         MIN(tanggal_produksi::date) AS production_date,
         SUM(berat_pk) AS output_kg,
         COUNT(*) FILTER (WHERE berat_pk IS NULL OR tanggal_produksi IS NULL) AS incomplete_result_count
  FROM app.hasil_produksi GROUP BY kloter_penggilingan_id
)
SELECT k.id AS batch_id, k.tanggal_mulai::date AS start_date,
       k.status::text AS status, k.total_berat_gabah AS header_input_kg,
       b.bridge_input_kg, COALESCE(b.incomplete_bridge_count,0) AS incomplete_bridge_count,
       COALESCE(r.result_count,0) AS result_count, r.production_date, r.output_kg,
       COALESCE(r.incomplete_result_count,0) AS incomplete_result_count
FROM app.kloter_penggilingan k
LEFT JOIN bridge b ON b.kloter_penggilingan_id = k.id
LEFT JOIN result r ON r.kloter_penggilingan_id = k.id;

CREATE OR REPLACE VIEW reporting.processing_status_daily AS
SELECT 'pengeringan'::text AS process, tanggal_mulai::date AS start_date,
       status::text AS status, COUNT(*) AS batch_count
FROM app.kloter_pengeringan GROUP BY tanggal_mulai::date, status
UNION ALL
SELECT 'penggilingan'::text, tanggal_mulai::date, status::text, COUNT(*)
FROM app.kloter_penggilingan GROUP BY tanggal_mulai::date, status;

CREATE OR REPLACE VIEW reporting.sales_factory_daily AS
SELECT v.tanggal::date AS sale_date, v.pabrik_id AS factory_id, f.nama AS factory_name,
       COUNT(*) AS sale_count, SUM(v.berat_pk) AS weight_kg,
       SUM(v.total_penjualan) AS value_rp,
       COUNT(*) FILTER (WHERE v.berat_pk IS NULL OR v.total_penjualan IS NULL) AS incomplete_count
FROM app.penjualan v
LEFT JOIN app.pabrik f ON f.id = v.pabrik_id
GROUP BY v.tanggal::date, v.pabrik_id, f.nama;

-- Nilai jenis_mutasi belum diverifikasi. Simpan mentah, jangan tebak tanda.
CREATE OR REPLACE VIEW reporting.stock_movement_daily AS
SELECT tanggal::date AS movement_date, jenis_mutasi::text AS movement_type,
       SUM(jumlah) AS quantity_kg, COUNT(*) AS movement_count,
       COUNT(*) FILTER (WHERE jumlah IS NULL) AS incomplete_count
FROM app.mutasi_stok GROUP BY tanggal::date, jenis_mutasi;

CREATE OR REPLACE VIEW reporting.expense_daily AS
SELECT tanggal::date AS expense_date, jenis_biaya AS expense_type,
       SUM(jumlah) AS value_rp, COUNT(*) AS expense_count,
       COUNT(*) FILTER (WHERE jumlah IS NULL) AS incomplete_count
FROM app.biaya_operasional GROUP BY tanggal::date, jenis_biaya;

CREATE OR REPLACE VIEW reporting.supplier_reference AS
SELECT id AS supplier_id, nama AS supplier_name, status::text AS status
FROM app.pengepul;

CREATE OR REPLACE VIEW reporting.factory_reference AS
SELECT id AS factory_id, nama AS factory_name FROM app.pabrik;
