DO $$
BEGIN
  IF (SELECT SUM(value_rp) FROM reporting.purchase_daily) <> 1000 THEN RAISE EXCEPTION 'purchase total'; END IF;
  IF (SELECT COUNT(DISTINCT purchase_id) FROM reporting.purchase_supplier_daily) <> 1 THEN RAISE EXCEPTION 'distinct invoices'; END IF;
  IF (SELECT SUM(value_rp) FROM reporting.purchase_supplier_daily) <> 1000 THEN RAISE EXCEPTION 'lot total'; END IF;
  IF (SELECT bridge_input_kg FROM reporting.production_batch WHERE batch_id=1) <> 100 THEN RAISE EXCEPTION 'bridge fanout'; END IF;
  IF (SELECT output_kg FROM reporting.production_batch WHERE batch_id=1) <> 65 THEN RAISE EXCEPTION 'result fanout'; END IF;
  IF (SELECT result_count FROM reporting.production_batch WHERE batch_id=2) <> 0 THEN RAISE EXCEPTION 'missing result'; END IF;
  IF (SELECT SUM(value_rp) FROM reporting.sales_factory_daily WHERE factory_id IS NULL) <> 600 THEN RAISE EXCEPTION 'unknown factory'; END IF;
  IF (SELECT SUM(quantity_kg) FROM reporting.stock_movement_daily WHERE movement_type='masuk') <> 75 THEN RAISE EXCEPTION 'movements'; END IF;
END $$;
