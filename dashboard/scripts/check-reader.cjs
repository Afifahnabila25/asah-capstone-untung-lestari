/* eslint-disable @typescript-eslint/no-require-imports */
const { loadEnvConfig } = require("@next/env");
const { Client } = require("pg");
const { readFileSync } = require("node:fs");
const { X509Certificate } = require("node:crypto");
const { resolve } = require("node:path");
loadEnvConfig(".", false, { info() {}, error() {} });

async function main() {
  const { DATABASE_URL, host, port, database, user, password } = process.env;
  let connection;
  if (DATABASE_URL) connection = new URL(DATABASE_URL);
  else {
    if (!host || !port || !database || !user || !password) throw new Error("CONFIG_MISSING");
    connection = new URL("postgresql://localhost");
    connection.hostname = host;
    connection.port = port;
    connection.pathname = "/" + encodeURIComponent(database);
    connection.username = user;
    connection.password = password;
  }
  if (/^(postgres|service_role)(\.|$)/i.test(decodeURIComponent(connection.username))) throw new Error("ROLE_DISALLOWED");
  const caPath = process.env.DATABASE_CA_CERT_PATH;
  if (!caPath) throw new Error("CA_PATH_MISSING");
  const ca = readFileSync(resolve(caPath), "utf8");
  const certificates = ca.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g);
  if (!certificates?.length || certificates.some(certificate => !new X509Certificate(certificate).ca)) throw new Error("CA_INVALID");
  const sslMode = connection.searchParams.get("sslmode");
  if ((sslMode && !["require", "verify-ca", "verify-full"].includes(sslMode)) ||
      connection.searchParams.has("sslcert") || connection.searchParams.has("sslkey") ||
      connection.searchParams.has("sslpassword") || connection.searchParams.get("ssl") === "false") throw new Error("SSL_OPTIONS_INVALID");
  for (const parameter of ["sslmode", "sslrootcert", "ssl"]) connection.searchParams.delete(parameter);
  const client = new Client({ connectionString: connection.toString(), ssl: { ca, rejectUnauthorized: true }, connectionTimeoutMillis: 10000 });
  await client.connect();
  try {
    const role = await client.query("SELECT current_user = $1 AS allowed", ["dashboard_reader"]);
    if (!role.rows[0]?.allowed) {
      console.log("Role database bukan dashboard_reader.");
      process.exitCode = 1;
      return;
    }
    const views = ["purchase_daily","purchase_supplier_daily","production_batch","processing_status_daily","sales_factory_daily","stock_movement_daily","expense_daily","supplier_reference","factory_reference"];
    const result = await client.query(`SELECT count(*)::int AS count FROM unnest($1::text[]) AS name
      WHERE to_regclass('reporting.' || name) IS NOT NULL
        AND has_table_privilege(to_regclass('reporting.' || name), 'SELECT')`, [views]);
    const access = await client.query(`SELECT count(*)::int AS count FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname=$1 AND c.relkind IN ('r','p','v','m') AND
      (has_table_privilege(c.oid,'SELECT') OR has_table_privilege(c.oid,'INSERT') OR has_table_privilege(c.oid,'UPDATE') OR has_table_privilege(c.oid,'DELETE') OR has_table_privilege(c.oid,'TRUNCATE') OR has_table_privilege(c.oid,'REFERENCES') OR has_table_privilege(c.oid,'TRIGGER'))`, ["app"]);
    console.log("Role dashboard_reader: ya");
    console.log(`Reporting view dengan SELECT: ${result.rows[0].count}/9`);
    console.log(`Objek operasional dengan hak akses: ${access.rows[0].count}`);
    if (result.rows[0].count !== 9 || access.rows[0].count !== 0) process.exitCode = 1;
    if (process.exitCode !== 1) {
      for (const view of views) {
        const metadata = await client.query(`SELECT * FROM reporting."${view}" LIMIT 0`);
        console.log(`${view}: ${metadata.fields.map(field => field.name).join(", ")}`);
      }
      const categories = await client.query("SELECT DISTINCT status FROM reporting.processing_status_daily WHERE status IS NOT NULL");
      const movements = await client.query("SELECT DISTINCT movement_type FROM reporting.stock_movement_daily WHERE movement_type IS NOT NULL");
      console.log("Status proses: " + categories.rows.map(row => row.status).join(", "));
      console.log("Jenis mutasi: " + movements.rows.map(row => row.movement_type).join(", "));
      await client.query("BEGIN READ ONLY");
      try {
        await client.query(`SELECT (SELECT SUM(value_rp) FROM reporting.purchase_daily WHERE purchase_date BETWEEN $1::date AND $2::date),
          (SELECT SUM(value_rp) FROM reporting.sales_factory_daily WHERE sale_date BETWEEN $1::date AND $2::date),
          (SELECT SUM(value_rp) FROM reporting.expense_daily WHERE expense_date BETWEEN $1::date AND $2::date)`,
        ["2026-01-01", "2026-12-31"]);
        console.log("Agregasi transaksi berparameter: berhasil.");
      } finally {
        await client.query("ROLLBACK");
      }
    }
  } finally { await client.end(); }
}
main().catch(error => {
  const candidate = error.code || error.message;
  const code = typeof candidate === "string" && /^[A-Z0-9_]+$/.test(candidate) ? candidate : "UNKNOWN";
  console.log(`Pemeriksaan koneksi gagal (kode ${code}).`);
  process.exitCode = 1;
});
