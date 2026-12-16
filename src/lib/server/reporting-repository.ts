import "server-only";
import { withReadOnlyDatabase } from "./database";

const reportingViews = [
  "purchase_daily", "purchase_supplier_daily", "production_batch",
  "processing_status_daily", "sales_factory_daily", "stock_movement_daily",
  "expense_daily", "supplier_reference", "factory_reference",
] as const;

export interface ReaderHealth {
  operationalAccessibleCount: number;
  views: { name: string; selectable: boolean }[];
}

/** Metadata only. Never returns transaction rows, credentials, or supplier names. */
export async function inspectReader(): Promise<ReaderHealth> {
  return withReadOnlyDatabase(async client => {
    const permissions = await client.query<{ name: string; selectable: boolean }>(
      `SELECT name,
         CASE WHEN to_regclass('reporting.' || name) IS NULL THEN false
              ELSE has_table_privilege(to_regclass('reporting.' || name), 'SELECT') END AS selectable
       FROM unnest($1::text[]) AS name`,
      [reportingViews],
    );
    const operational = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = $1 AND c.relkind IN ('r', 'p', 'v', 'm')
         AND (has_table_privilege(c.oid, 'SELECT') OR has_table_privilege(c.oid, 'INSERT')
           OR has_table_privilege(c.oid, 'UPDATE') OR has_table_privilege(c.oid, 'DELETE')
           OR has_table_privilege(c.oid, 'TRUNCATE') OR has_table_privilege(c.oid, 'REFERENCES')
           OR has_table_privilege(c.oid, 'TRIGGER'))`,
      ["app"],
    );
    return { operationalAccessibleCount: Number(operational.rows[0]?.count ?? 0), views: permissions.rows };
  });
}

export interface DateRange {
  from: string;
  to: string;
}

export interface TransactionSummary {
  purchaseRp: string | null;
  purchaseKg: string | null;
  salesRp: string | null;
  salesKg: string | null;
  expenseRp: string | null;
  purchaseIncomplete: string;
  salesIncomplete: string;
  expenseIncomplete: string;
}

/** Independent fact aggregation avoids multiplying totals across reporting views. */
export async function getTransactionSummary(range: DateRange): Promise<TransactionSummary> {
  return withReadOnlyDatabase(async client => {
    const result = await client.query<TransactionSummary>(
      `WITH purchase AS (
        SELECT SUM(value_rp) AS value_rp, SUM(weight_kg) AS weight_kg,
               COALESCE(SUM(incomplete_count), 0)::text AS incomplete
        FROM reporting.purchase_daily WHERE purchase_date BETWEEN $1::date AND $2::date
      ), sale AS (
        SELECT SUM(value_rp) AS value_rp, SUM(weight_kg) AS weight_kg,
               COALESCE(SUM(incomplete_count), 0)::text AS incomplete
        FROM reporting.sales_factory_daily WHERE sale_date BETWEEN $1::date AND $2::date
      ), expense AS (
        SELECT SUM(value_rp) AS value_rp,
               COALESCE(SUM(incomplete_count), 0)::text AS incomplete
        FROM reporting.expense_daily WHERE expense_date BETWEEN $1::date AND $2::date
      )
      SELECT purchase.value_rp::text AS "purchaseRp", purchase.weight_kg::text AS "purchaseKg",
             sale.value_rp::text AS "salesRp", sale.weight_kg::text AS "salesKg",
             expense.value_rp::text AS "expenseRp", purchase.incomplete AS "purchaseIncomplete",
             sale.incomplete AS "salesIncomplete", expense.incomplete AS "expenseIncomplete"
      FROM purchase CROSS JOIN sale CROSS JOIN expense`,
      [range.from, range.to],
    );
    return result.rows[0];
  });
}

export interface ProductionSummary {
  inputKg: string | null;
  outputKg: string | null;
  yieldPercent: string | null;
  validCount: string;
  withoutResultCount: string;
  anomalousCount: string;
}

/** Finished batches without a production date are counted by start date. */
export async function getProductionSummary(range: DateRange): Promise<ProductionSummary> {
  return withReadOnlyDatabase(async client => {
    const result = await client.query<ProductionSummary>(
      `WITH eligible AS (
        SELECT header_input_kg, output_kg
        FROM reporting.production_batch
        WHERE status = $3 AND production_date BETWEEN $1::date AND $2::date
          AND result_count = 1 AND incomplete_result_count = 0
          AND incomplete_bridge_count = 0 AND header_input_kg > 0
          AND bridge_input_kg = header_input_kg AND output_kg IS NOT NULL
      ), anomalies AS (
        SELECT COUNT(*) FILTER (WHERE result_count = 0) AS missing,
               COUNT(*) FILTER (WHERE result_count > 1 OR incomplete_result_count > 0
                 OR incomplete_bridge_count > 0 OR header_input_kg IS DISTINCT FROM bridge_input_kg) AS anomalous
        FROM reporting.production_batch
        WHERE status = $3 AND start_date BETWEEN $1::date AND $2::date
      )
      SELECT SUM(header_input_kg)::text AS "inputKg", SUM(output_kg)::text AS "outputKg",
             (100 * SUM(output_kg) / NULLIF(SUM(header_input_kg),0))::text AS "yieldPercent",
             COUNT(*)::text AS "validCount", anomalies.missing::text AS "withoutResultCount",
             anomalies.anomalous::text AS "anomalousCount"
      FROM eligible CROSS JOIN anomalies GROUP BY anomalies.missing, anomalies.anomalous`,
      [range.from, range.to, "selesai"],
    );
    return result.rows[0];
  });
}

export interface StockSummary {
  openingKg: string | null;
  incomingKg: string | null;
  outgoingKg: string | null;
  closingKg: string | null;
  invalidCount: string;
}

export async function getStockSummary(range: DateRange): Promise<StockSummary> {
  return withReadOnlyDatabase(async client => {
    const result = await client.query<StockSummary>(
      `WITH base AS (
        SELECT movement_date, movement_type, quantity_kg, movement_count, incomplete_count
        FROM reporting.stock_movement_daily WHERE movement_date <= $2::date
      ), totals AS (
        SELECT COALESCE(SUM(movement_count) FILTER (WHERE movement_type IS NULL
                 OR movement_type NOT IN ($3, $4) OR incomplete_count > 0 OR quantity_kg IS NULL), 0) AS invalid,
          SUM(CASE WHEN movement_date < $1::date AND movement_type = $3 THEN quantity_kg
                   WHEN movement_date < $1::date AND movement_type = $4 THEN -quantity_kg ELSE 0 END) AS opening,
          SUM(CASE WHEN movement_date >= $1::date AND movement_type = $3 THEN quantity_kg ELSE 0 END) AS incoming,
          SUM(CASE WHEN movement_date >= $1::date AND movement_type = $4 THEN quantity_kg ELSE 0 END) AS outgoing
        FROM base
      )
      SELECT CASE WHEN invalid = 0 THEN opening END::text AS "openingKg",
             CASE WHEN invalid = 0 THEN incoming END::text AS "incomingKg",
             CASE WHEN invalid = 0 THEN outgoing END::text AS "outgoingKg",
             CASE WHEN invalid = 0 THEN opening + incoming - outgoing END::text AS "closingKg",
             invalid::text AS "invalidCount" FROM totals`,
      [range.from, range.to, "masuk", "keluar"],
    );
    return result.rows[0];
  });
}
