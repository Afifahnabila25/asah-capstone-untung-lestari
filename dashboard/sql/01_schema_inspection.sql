-- Proposal read-only. Jalankan hanya pada lingkungan yang telah diizinkan.
SELECT table_schema, table_name, column_name, data_type, udt_name,
       is_nullable, ordinal_position
FROM information_schema.columns
WHERE table_schema = 'app'
  AND table_name IN ('pengepul','pabrik','pembelian','lots',
    'kloter_pengeringan','kloter_pengeringan_lots','kloter_penggilingan',
    'kloter_penggilingan_lots','hasil_produksi','penjualan',
    'biaya_operasional','mutasi_stok')
ORDER BY table_name, ordinal_position;

SELECT tc.table_name, tc.constraint_name, tc.constraint_type,
       kcu.column_name, ccu.table_schema AS referenced_schema,
       ccu.table_name AS referenced_table, ccu.column_name AS referenced_column
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu
  ON kcu.constraint_catalog = tc.constraint_catalog
 AND kcu.constraint_schema = tc.constraint_schema
 AND kcu.constraint_name = tc.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_catalog = tc.constraint_catalog
 AND ccu.constraint_schema = tc.constraint_schema
 AND ccu.constraint_name = tc.constraint_name
WHERE tc.table_schema = 'app'
  AND tc.constraint_type IN ('PRIMARY KEY','FOREIGN KEY','UNIQUE','CHECK')
ORDER BY tc.table_name, tc.constraint_name, kcu.ordinal_position;

SELECT table_schema, table_name, privilege_type, grantee
FROM information_schema.role_table_grants
WHERE table_schema IN ('app','reporting')
ORDER BY table_schema, table_name, privilege_type;
