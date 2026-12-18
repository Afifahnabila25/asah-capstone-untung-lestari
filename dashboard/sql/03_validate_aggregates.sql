-- Pemeriksaan read-only. Hasil berupa ringkasan, bukan catatan transaksi mentah.
-- Jalankan dengan role yang disetujui, pada lingkungan uji dahulu.
WITH lot_totals AS (
  SELECT pembelian_id, SUM(berat_awal) AS lot_weight, SUM(total_harga) AS lot_value,
         COUNT(*) FILTER (WHERE berat_awal IS NULL OR total_harga IS NULL) AS incomplete_lots
  FROM app.lots GROUP BY pembelian_id
)
SELECT COUNT(*) AS invoices_checked,
       COUNT(*) FILTER (WHERE l.pembelian_id IS NULL) AS invoices_without_lots,
       COUNT(*) FILTER (WHERE p.total_berat_gabah IS DISTINCT FROM l.lot_weight
                         OR p.total_pembelian IS DISTINCT FROM l.lot_value) AS mismatched_invoices,
       COUNT(*) FILTER (WHERE l.incomplete_lots > 0) AS invoices_with_incomplete_lots
FROM app.pembelian p LEFT JOIN lot_totals l ON l.pembelian_id=p.id;

SELECT COUNT(*) AS batches, COUNT(*) FILTER (WHERE result_count=0) AS no_results,
       COUNT(*) FILTER (WHERE result_count>1) AS multiple_results,
       COUNT(*) FILTER (WHERE header_input_kg IS DISTINCT FROM bridge_input_kg) AS input_mismatches,
       COUNT(*) FILTER (WHERE incomplete_bridge_count>0 OR incomplete_result_count>0) AS incomplete_batches
FROM reporting.production_batch;

-- Nilai kategori harus direview sebelum pemetaan tanda atau status final.
SELECT movement_type, COUNT(*) AS days, SUM(movement_count) AS movements,
       SUM(incomplete_count) AS incomplete
FROM reporting.stock_movement_daily GROUP BY movement_type ORDER BY movement_type;
SELECT process, status, SUM(batch_count) AS batches
FROM reporting.processing_status_daily GROUP BY process, status ORDER BY process, status;

-- Jumlah orphan hanya diagnostik, tidak menampilkan ID atau PII.
SELECT 'lot_purchase' AS relation, COUNT(*) AS orphan_count
FROM app.lots l LEFT JOIN app.pembelian p ON p.id=l.pembelian_id
WHERE l.pembelian_id IS NOT NULL AND p.id IS NULL
UNION ALL
SELECT 'lot_supplier', COUNT(*)
FROM app.lots l LEFT JOIN app.pengepul s ON s.id=l.pengepul_id
WHERE l.pengepul_id IS NOT NULL AND s.id IS NULL
UNION ALL
SELECT 'sale_factory', COUNT(*)
FROM app.penjualan v LEFT JOIN app.pabrik f ON f.id=v.pabrik_id
WHERE v.pabrik_id IS NOT NULL AND f.id IS NULL
UNION ALL
SELECT 'result_batch', COUNT(*)
FROM app.hasil_produksi r LEFT JOIN app.kloter_penggilingan k ON k.id=r.kloter_penggilingan_id
WHERE r.kloter_penggilingan_id IS NOT NULL AND k.id IS NULL
UNION ALL
SELECT 'grinding_bridge_batch', COUNT(*)
FROM app.kloter_penggilingan_lots b LEFT JOIN app.kloter_penggilingan k ON k.id=b.kloter_penggilingan_id
WHERE b.kloter_penggilingan_id IS NOT NULL AND k.id IS NULL
UNION ALL
SELECT 'grinding_bridge_lot', COUNT(*)
FROM app.kloter_penggilingan_lots b LEFT JOIN app.lots l ON l.id=b.lot_id
WHERE b.lot_id IS NOT NULL AND l.id IS NULL;
