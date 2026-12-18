import "server-only";
import { readFileSync } from "node:fs";
import { X509Certificate } from "node:crypto";
import { resolve } from "node:path";
import { Pool, type PoolClient } from "pg";
import { isTransientConnectionError } from "./transient-error";

let pool: Pool | undefined;

function getPool(): Pool {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  let url: URL;
  if (connectionString) {
    try {
      url = new URL(connectionString);
    } catch {
      throw new Error("Konfigurasi database tidak valid.");
    }
  } else {
    const { host, port, database, user, password } = process.env;
    if (!host || !port || !database || !user || !password || !/^\d+$/.test(port)) {
      throw new Error("Konfigurasi database belum tersedia.");
    }
    url = new URL("postgresql://localhost");
    url.hostname = host;
    url.port = port;
    url.pathname = "/" + encodeURIComponent(database);
    url.username = user;
    url.password = password;
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) ||
      /^(postgres|service_role)(\.|$)/i.test(decodeURIComponent(url.username))) {
    throw new Error("Koneksi database tidak diizinkan.");
  }
  const caPath = process.env.DATABASE_CA_CERT_PATH;
  const caPem = process.env.DATABASE_CA_CERT_PEM;
  if (!caPem && !caPath) throw new Error("Sertifikat CA database belum tersedia.");
  let ca: string;
  try {
    ca = caPem ? caPem.replace(/\\n/g, "\n") : readFileSync(resolve(caPath!), "utf8");
    const certificates = ca.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g);
    if (!certificates?.length || certificates.some(certificate => !new X509Certificate(certificate).ca)) {
      throw new Error("Invalid CA");
    }
  } catch {
    throw new Error("Sertifikat CA database tidak valid atau tidak tersedia.");
  }
  // SSL options in the URI must not override our verified TLS settings.
  const sslMode = url.searchParams.get("sslmode");
  if ((sslMode && !["require", "verify-ca", "verify-full"].includes(sslMode)) ||
      url.searchParams.has("sslcert") || url.searchParams.has("sslkey") ||
      url.searchParams.has("sslpassword") || url.searchParams.get("ssl") === "false") {
    throw new Error("Konfigurasi TLS harus menggunakan pengaturan server.");
  }
  for (const parameter of ["sslmode", "sslrootcert", "ssl"]) url.searchParams.delete(parameter);
  pool = new Pool({
    connectionString: url.toString(),
    ssl: { ca, rejectUnauthorized: true },
    max: 3,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 10000,
    statement_timeout: 10000,
  });
  // Idle connections may be closed by the pooler. pg removes them after this event.
  pool.on("error", () => {});
  return pool;
}

async function runReadOnly<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  let transactionOpen = false;
  let discard = false;
  const onConnectionError = () => { discard = true; };
  client.on("error", onConnectionError);
  try {
    const role = await client.query<{ allowed: boolean }>(
      "SELECT current_user = $1 AS allowed", ["dashboard_reader"],
    );
    if (!role.rows[0]?.allowed) throw new Error("Role database tidak diizinkan.");
    await client.query("BEGIN READ ONLY");
    transactionOpen = true;
    const result = await run(client);
    await client.query("COMMIT");
    transactionOpen = false;
    return result;
  } catch (error) {
    if (transactionOpen) {
      try { await client.query("ROLLBACK"); } catch { discard = true; }
    }
    throw error;
  } finally {
    client.removeListener("error", onConnectionError);
    client.release(discard);
  }
}

export async function withReadOnlyDatabase<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  try {
    return await runReadOnly(run);
  } catch (error) {
    if (!isTransientConnectionError(error)) throw error;
    await new Promise(resolve => setTimeout(resolve, 200));
    return runReadOnly(run);
  }
}
