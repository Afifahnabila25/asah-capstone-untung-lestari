/** Kontrak usulan, belum menjadi endpoint live. Numeric database dikirim sebagai decimal string. */
export type Decimal = string;
export type ISODate = string;
export type Granularity = "day" | "week" | "month";
export type Provenance = "verified_primary" | "synthetic" | "new_operational" | "mixed" | "unknown";
export type ReportName = "overview" | "procurement" | "production" | "inventory-sales" | "financial";
export interface ReportQuery {
  from: ISODate;
  to: ISODate;
  granularity?: Granularity;
  supplierId?: string;
  factoryId?: string;
  noteType?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}
export interface ReportMeta {
  from: ISODate;
  to: ISODate;
  mode: "mock" | "live";
  provenance: Provenance;
  generatedAt: string;
  warnings: string[];
  page?: number;
  pageSize?: number;
  totalRows?: number;
}
export interface ReportResponse<T> { data: T; meta: ReportMeta }
export interface ApiError { error: { code: string; message: string; requestId?: string } }
export interface SupplierRow { supplierId: string | null; name: string; noteCount: number; weightKg: Decimal | null; valueRp: Decimal | null; weightedPriceRpPerKg: Decimal | null }
export interface FactoryRow { factoryId: string | null; name: string; weightKg: Decimal | null; valueRp: Decimal | null; weightedPriceRpPerKg: Decimal | null }
export interface PeriodValues { period: ISODate; purchaseRp: Decimal | null; salesRp: Decimal | null; expenseRp: Decimal | null }
export interface PurchasePeriod { period: ISODate; weightKg: Decimal | null; valueRp: Decimal | null; weightedPriceRpPerKg: Decimal | null }
export interface ProductionPeriod { period: ISODate; inputKg: Decimal | null; outputKg: Decimal | null; yieldPercent: Decimal | null }
export interface ProductionRow { batchId: string; productionDate: ISODate | null; inputKg: Decimal | null; outputKg: Decimal | null; yieldPercent: Decimal | null; resultCount: number }
export interface StatusRow { process: "pengeringan" | "penggilingan"; startDate: ISODate; status: string | null; count: number }
export interface StockPeriod { period: ISODate; incomingKg: Decimal | null; outgoingKg: Decimal | null; closingKg: Decimal | null }
export interface ExpenseRow { kind: string | null; valueRp: Decimal | null }
export interface OverviewReport {
  kpis: { purchaseRp: Decimal | null; salesRp: Decimal | null; purchaseKg: Decimal | null; yieldPercent: Decimal | null };
  series: { transactions: PeriodValues[]; suppliers: SupplierRow[] };
  rows: SupplierRow[];
}
export interface ProcurementReport {
  kpis: { purchaseKg: Decimal | null; purchaseRp: Decimal | null; weightedPriceRpPerKg: Decimal | null; noteCount: number };
  series: { purchases: PurchasePeriod[]; suppliers: SupplierRow[] };
  rows: SupplierRow[];
}
export interface ProductionReport {
  kpis: { inputKg: Decimal | null; outputKg: Decimal | null; yieldPercent: Decimal | null; completedWithResultCount: number; completedWithoutResultCount: number };
  series: { production: ProductionPeriod[]; status: StatusRow[] };
  rows: ProductionRow[];
}
export interface InventorySalesReport {
  kpis: { openingKg: Decimal | null; closingKg: Decimal | null; salesKg: Decimal | null; salesRp: Decimal | null; weightedPriceRpPerKg: Decimal | null };
  series: { stock: StockPeriod[]; factories: FactoryRow[] };
  rows: FactoryRow[];
}
export interface FinancialReport {
  kpis: { salesRp: Decimal | null; purchaseRp: Decimal | null; expenseRp: Decimal | null; transactionDifferenceRp: Decimal | null };
  series: { transactions: PeriodValues[]; expenses: ExpenseRow[] };
  rows: (PeriodValues & { transactionDifferenceRp: Decimal | null })[];
}
export interface MetadataResponse {
  from: ISODate | null; to: ISODate | null;
  suppliers: { id: string; name: string }[];
  factories: { id: string; name: string }[];
  noteTypes: string[];
  allowedFilters: Record<ReportName, string[]>;
  mode: "mock" | "live";
  provenance: Provenance;
  generatedAt: string;
  warnings: string[];
}
