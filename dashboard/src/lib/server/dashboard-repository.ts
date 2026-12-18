import "server-only";
import { withReadOnlyDatabase } from "./database";
import type { ReportName } from "@/types/reports";

type Value = string | number | null;
export type ReportRow = Record<string, Value>;
export interface DashboardData {
  summary: ReportRow;
  primary: ReportRow[];
  secondary: ReportRow[];
  detail: ReportRow[];
  status: ReportRow[];
  warnings: string[];
}
export interface DashboardFilters { from: string; to: string; supplierId?: string; noteType?: string; factoryId?: string; status?: string }

export async function getMetadata() {
  return withReadOnlyDatabase(async client => {
    const result = await client.query<{
      from: string | null; to: string | null;
      suppliers: {id:string;name:string}[]; factories: {id:string;name:string}[];
      note_types: string[]; statuses: string[];
    }>(`
      WITH dates AS (SELECT day FROM (
        SELECT purchase_date AS day FROM reporting.purchase_daily
        UNION ALL SELECT sale_date FROM reporting.sales_factory_daily
        UNION ALL SELECT production_date FROM reporting.production_batch
        UNION ALL SELECT movement_date FROM reporting.stock_movement_daily
        UNION ALL SELECT expense_date FROM reporting.expense_daily
      ) d)
      SELECT (SELECT MIN(day)::text FROM dates) AS "from", (SELECT MAX(day)::text FROM dates) AS "to",
        COALESCE((SELECT json_agg(json_build_object('id',supplier_id::text,'name',supplier_name) ORDER BY supplier_name)
          FROM reporting.supplier_reference WHERE supplier_id IS NOT NULL),'[]'::json) AS suppliers,
        COALESCE((SELECT json_agg(json_build_object('id',factory_id::text,'name',factory_name) ORDER BY factory_name)
          FROM reporting.factory_reference WHERE factory_id IS NOT NULL),'[]'::json) AS factories,
        COALESCE((SELECT json_agg(name ORDER BY name) FROM (SELECT DISTINCT note_type::text AS name FROM reporting.purchase_daily WHERE note_type IS NOT NULL) t),'[]'::json) AS note_types,
        COALESCE((SELECT json_agg(name ORDER BY name) FROM (SELECT DISTINCT status::text AS name FROM reporting.processing_status_daily WHERE status IS NOT NULL) s),'[]'::json) AS statuses`);
    const metadata=result.rows[0];
    return { from: metadata.from, to: metadata.to, suppliers: metadata.suppliers, factories: metadata.factories,
      noteTypes: metadata.note_types, statuses: metadata.statuses,
      allowedFilters:{overview:[],procurement:["supplierId","noteType"],production:["status"],"inventory-sales":["factoryId"],financial:[]},
      mode:"live", provenance:"mixed", generatedAt:new Date().toISOString(), warnings:[] };
  });
}

export async function getDashboardData(report: ReportName, filter: DashboardFilters): Promise<DashboardData> {
  return withReadOnlyDatabase(async client => {
    const args = [filter.from, filter.to, filter.supplierId ?? null, filter.noteType ?? null, filter.factoryId ?? null];
    const data: DashboardData = { summary:{}, primary:[], secondary:[], detail:[], status:[], warnings:[] };
    const supplierCondition = "purchase_date BETWEEN $1::date AND $2::date AND ($3::text IS NULL OR supplier_id::text = $3) AND ($4::text IS NULL OR note_type::text = $4) AND ($5::text IS NULL OR $5::text IS NOT NULL)";
    const purchaseCondition = "purchase_date BETWEEN $1::date AND $2::date AND ($3::text IS NULL OR $3::text IS NOT NULL) AND ($4::text IS NULL OR note_type::text = $4) AND ($5::text IS NULL OR $5::text IS NOT NULL)";
    const saleCondition = "sale_date BETWEEN $1::date AND $2::date AND ($3::text IS NULL OR $3::text IS NOT NULL) AND ($4::text IS NULL OR $4::text IS NOT NULL) AND ($5::text IS NULL OR factory_id::text = $5)";
    if (report === "overview" || report === "procurement" || report === "financial") {
      const fromSupplier = report === "procurement" && Boolean(filter.supplierId);
      const purchaseView = fromSupplier ? "reporting.purchase_supplier_daily" : "reporting.purchase_daily";
      const condition = fromSupplier ? supplierCondition : purchaseCondition;
      const incomplete = fromSupplier ? "incomplete_lot_count" : "incomplete_count";
      const count = fromSupplier ? "COUNT(DISTINCT purchase_id)" : "COALESCE(SUM(note_count),0)";
      const purchase = await client.query<ReportRow>(`SELECT SUM(value_rp)::text AS value, SUM(weight_kg)::text AS weight,
        CASE WHEN SUM(${incomplete}) = 0 THEN (SUM(value_rp) / NULLIF(SUM(weight_kg),0))::text END AS price,
        ${count}::int AS notes, COALESCE(SUM(${incomplete}),0)::int AS incomplete
        FROM ${purchaseView} WHERE ${condition}`, args);
      data.summary = purchase.rows[0];
      if (Number(data.summary.incomplete) > 0) data.warnings.push("Data pembelian tidak lengkap. Nilai total dapat belum lengkap.");
      const monthly = await client.query<ReportRow>(`SELECT to_char(date_trunc('month', purchase_date), 'YYYY-MM-DD') AS period,
        SUM(value_rp)::text AS purchase, SUM(weight_kg)::text AS weight,
        CASE WHEN SUM(${incomplete}) = 0 THEN (SUM(value_rp)/NULLIF(SUM(weight_kg),0))::text END AS price
        FROM ${purchaseView} WHERE ${condition} GROUP BY 1 ORDER BY 1`, args);
      data.primary = monthly.rows;
      if (report !== "financial") {
        const suppliers = await client.query<ReportRow>(`SELECT supplier_id::text AS id, COALESCE(supplier_name,'Tidak tercatat') AS name,
          COUNT(DISTINCT purchase_id)::int AS notes, SUM(weight_kg)::text AS weight, SUM(value_rp)::text AS value,
          CASE WHEN SUM(incomplete_lot_count)=0 THEN (SUM(value_rp)/NULLIF(SUM(weight_kg),0))::text END AS price
          FROM reporting.purchase_supplier_daily WHERE ${supplierCondition}
          GROUP BY supplier_id,supplier_name ORDER BY SUM(weight_kg) DESC NULLS LAST`, args);
        data.secondary = suppliers.rows;
        data.detail = suppliers.rows;
      }
    }
    if (report === "overview" || report === "financial" || report === "inventory-sales") {
      const sales = await client.query<ReportRow>(`SELECT SUM(value_rp)::text AS sales, SUM(weight_kg)::text AS sold,
        CASE WHEN SUM(incomplete_count)=0 THEN (SUM(value_rp)/NULLIF(SUM(weight_kg),0))::text END AS saleprice,
        COALESCE(SUM(incomplete_count),0)::int AS "salesIncomplete" FROM reporting.sales_factory_daily WHERE ${saleCondition}`, args);
      Object.assign(data.summary, sales.rows[0]);
      if (Number(sales.rows[0].salesIncomplete) > 0) {
        data.warnings.push("Data penjualan tidak lengkap.");
        data.summary.sales = null;
        data.summary.sold = null;
      }
      if (report === "inventory-sales") {
        const factories = await client.query<ReportRow>(`SELECT factory_id::text AS id, COALESCE(factory_name,'Pabrik tidak tercatat') AS name,
          SUM(weight_kg)::text AS weight, SUM(value_rp)::text AS value,
          CASE WHEN SUM(incomplete_count)=0 THEN (SUM(value_rp)/NULLIF(SUM(weight_kg),0))::text END AS price
          FROM reporting.sales_factory_daily WHERE ${saleCondition} GROUP BY factory_id,factory_name ORDER BY SUM(value_rp) DESC NULLS LAST`, args);
        data.secondary = factories.rows; data.detail = factories.rows;
      } else {
        const monthly = await client.query<ReportRow>(`SELECT to_char(date_trunc('month',sale_date),'YYYY-MM-DD') AS period,
          SUM(value_rp)::text AS sales FROM reporting.sales_factory_daily WHERE ${saleCondition} GROUP BY 1 ORDER BY 1`, args);
        data.secondary = monthly.rows;
      }
    }
    if (report === "overview" || report === "production") {
      const valid = `status = 'selesai' AND result_count = 1 AND incomplete_result_count = 0 AND incomplete_bridge_count = 0
        AND header_input_kg > 0 AND bridge_input_kg = header_input_kg AND output_kg IS NOT NULL`;
      const summary = await client.query<ReportRow>(`SELECT SUM(header_input_kg)::text AS input, SUM(output_kg)::text AS output,
        (100*SUM(output_kg)/NULLIF(SUM(header_input_kg),0))::text AS yield, COUNT(*)::int AS batches
        FROM reporting.production_batch WHERE production_date BETWEEN $1::date AND $2::date AND ${valid}`, args.slice(0,2));
      Object.assign(data.summary, summary.rows[0]);
      if (report === "production") {
        const monthly = await client.query<ReportRow>(`SELECT to_char(date_trunc('month',production_date),'YYYY-MM-DD') AS period,
          SUM(header_input_kg)::text AS input, SUM(output_kg)::text AS output,
          (100*SUM(output_kg)/NULLIF(SUM(header_input_kg),0))::text AS yield
          FROM reporting.production_batch WHERE production_date BETWEEN $1::date AND $2::date AND ${valid} GROUP BY 1 ORDER BY 1`, args.slice(0,2));
        data.primary = monthly.rows;
        const batches = await client.query<ReportRow>(`SELECT batch_id::text AS id, production_date::text AS date,
          header_input_kg::text AS input, output_kg::text AS output,
          (100*output_kg/NULLIF(header_input_kg,0))::text AS yield
          FROM reporting.production_batch WHERE production_date BETWEEN $1::date AND $2::date AND ${valid}
          ORDER BY production_date DESC`, args.slice(0,2));
        data.detail = batches.rows;
        const statuses = await client.query<ReportRow>(`SELECT process,status,SUM(batch_count)::int AS count
          FROM reporting.processing_status_daily WHERE start_date BETWEEN $1::date AND $2::date
          AND ($3::text IS NULL OR status = $3) GROUP BY process,status ORDER BY process,status`, [filter.from,filter.to,filter.status??null]);
        data.status = statuses.rows;
        const missing = await client.query<{ count:number }>(`SELECT COUNT(*)::int AS count FROM reporting.production_batch
          WHERE status='selesai' AND result_count=0 AND start_date BETWEEN $1::date AND $2::date`, args.slice(0,2));
        if (missing.rows[0].count) data.warnings.push(`${missing.rows[0].count} kloter selesai tanpa hasil, berdasarkan tanggal mulai.`);
        const anomalies = await client.query<{ count:number }>(`SELECT COUNT(*)::int AS count FROM reporting.production_batch
          WHERE status='selesai' AND production_date BETWEEN $1::date AND $2::date
          AND (result_count > 1 OR incomplete_result_count > 0 OR incomplete_bridge_count > 0
            OR header_input_kg IS NULL OR header_input_kg <= 0 OR output_kg IS NULL
            OR header_input_kg IS DISTINCT FROM bridge_input_kg)`, args.slice(0,2));
        if (anomalies.rows[0].count) data.warnings.push(`${anomalies.rows[0].count} kloter bermasalah dikecualikan dari metrik berdasarkan tanggal produksi.`);
      }
    }
    if (report === "inventory-sales") {
      const stock = await client.query<ReportRow>(`WITH totals AS (
          SELECT COUNT(*) FILTER (WHERE movement_type IS NULL OR movement_type NOT IN ('masuk','keluar') OR incomplete_count > 0 OR quantity_kg IS NULL) AS invalid,
            SUM(CASE WHEN movement_date < $1::date AND movement_type='masuk' THEN quantity_kg WHEN movement_date < $1::date AND movement_type='keluar' THEN -quantity_kg ELSE 0 END) AS opening,
            SUM(CASE WHEN movement_date >= $1::date AND movement_type='masuk' THEN quantity_kg ELSE 0 END) AS incoming,
            SUM(CASE WHEN movement_date >= $1::date AND movement_type='keluar' THEN quantity_kg ELSE 0 END) AS outgoing
          FROM reporting.stock_movement_daily WHERE movement_date <= $2::date)
        SELECT CASE WHEN invalid=0 THEN opening END::text AS opening,
          CASE WHEN invalid=0 THEN incoming END::text AS incoming, CASE WHEN invalid=0 THEN outgoing END::text AS outgoing,
          CASE WHEN invalid=0 THEN opening+incoming-outgoing END::text AS closing, invalid::int
        FROM totals`, args.slice(0,2));
      Object.assign(data.summary, stock.rows[0]);
      if (Number(stock.rows[0].invalid)>0) data.warnings.push("Saldo stok tidak tersedia karena terdapat mutasi tidak lengkap atau tidak dikenal.");
      const monthly = await client.query<ReportRow>(`SELECT to_char(date_trunc('month',movement_date),'YYYY-MM-DD') AS period,
        SUM(CASE WHEN movement_type='masuk' THEN quantity_kg ELSE 0 END)::text AS incoming,
        SUM(CASE WHEN movement_type='keluar' THEN quantity_kg ELSE 0 END)::text AS outgoing
        FROM reporting.stock_movement_daily WHERE movement_date BETWEEN $1::date AND $2::date GROUP BY 1 ORDER BY 1`, args.slice(0,2));
      data.primary = Number(stock.rows[0].invalid)>0 ? [] : monthly.rows;
    }
    if (report === "financial") {
      const costs = await client.query<ReportRow>(`SELECT COALESCE(expense_type::text,'Tidak tercatat') AS name,
        SUM(value_rp)::text AS value FROM reporting.expense_daily WHERE expense_date BETWEEN $1::date AND $2::date GROUP BY expense_type ORDER BY SUM(value_rp) DESC NULLS LAST`, args.slice(0,2));
      data.detail = costs.rows;
      const expenses = await client.query<ReportRow>(`SELECT to_char(date_trunc('month',expense_date),'YYYY-MM-DD') AS period,
        SUM(value_rp)::text AS expense FROM reporting.expense_daily WHERE expense_date BETWEEN $1::date AND $2::date GROUP BY 1 ORDER BY 1`, args.slice(0,2));
      data.status = expenses.rows;
      const total = await client.query<ReportRow>(`SELECT SUM(value_rp)::text AS expense, COALESCE(SUM(incomplete_count),0)::int AS incomplete
        FROM reporting.expense_daily WHERE expense_date BETWEEN $1::date AND $2::date`, args.slice(0,2));
      data.summary.expense = total.rows[0].expense;
      data.summary.expenseIncomplete = total.rows[0].incomplete;
      if (Number(total.rows[0].incomplete)>0) {
        data.warnings.push("Data biaya tidak lengkap.");
        data.summary.expense = null;
      }
    }
    return data;
  });
}
