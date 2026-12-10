// Kontrak API laporan konsolidasi owner (multi-toko).
// Nilai uang dikirim sebagai string desimal (rust_decimal).

export interface OwnerReportParams {
  store_id?: number;
  start_date?: string; // YYYY-MM-DD
  end_date?: string; // YYYY-MM-DD
  days?: number;
}

export interface InventoryValuationParams {
  store_id?: number;
}

export interface StoreSalesRow {
  store_id: number;
  store_name: string;
  gross_sales: string;
  returns_amount: string;
  net_sales: string;
  transactions: number;
  items_sold: number;
  cogs: string;
  gross_profit: string;
  expenses: string;
  net_profit: string;
  sales_percentage: number;
}

export interface ConsolidatedTotals {
  gross_sales: string;
  returns_amount: string;
  net_sales: string;
  transactions: number;
  items_sold: number;
  store_count: number;
}

export interface ProfitLoss {
  gross_sales: string;
  returns_amount: string;
  net_sales: string;
  cogs: string;
  gross_profit: string;
  gross_margin_percent: number;
  expenses: string;
  net_profit: string;
  net_margin_percent: number;
}

export interface OwnerPaymentMethodRow {
  payment_method_id: string;
  payment_method_name: string;
  revenue: string;
  transactions: number;
  percentage: number;
}

export interface OwnerBestProductRow {
  product_id: number;
  product_name: string;
  qty: number;
  revenue: string;
  cogs: string;
  gross_profit: string;
}

export interface CashierSalesRow {
  user_id: number;
  full_name: string;
  transactions: number;
  revenue: string;
  average_transaction: string;
}

export interface CashFlow {
  opening: string;
  cash_sales: string;
  cash_in: string;
  cash_out: string;
  expense: string;
  refund: string;
  net_cash_flow: string;
}

export interface OwnerDailyPoint {
  date: string;
  gross_sales: string;
  net_sales: string;
  transactions: number;
}

export interface OwnerReportResult {
  start_date: string;
  end_date: string;
  consolidated: boolean;
  totals: ConsolidatedTotals;
  profit_loss: ProfitLoss;
  stores: StoreSalesRow[];
  payment_methods: OwnerPaymentMethodRow[];
  best_products: OwnerBestProductRow[];
  cashiers: CashierSalesRow[];
  cash_flow: CashFlow;
  daily: OwnerDailyPoint[];
}

export interface OwnerReportResponse {
  status: string;
  message: string;
  data: OwnerReportResult | null;
}

export interface StoreInventoryRow {
  store_id: number;
  store_name: string;
  sku_count: number;
  available_stock: number;
  quarantine_stock: number;
  damaged_stock: number;
  cost_value: string;
  retail_value: string;
}

export interface InventoryValuation {
  as_of: string;
  sku_count: number;
  available_stock: number;
  quarantine_stock: number;
  damaged_stock: number;
  cost_value: string;
  retail_value: string;
  potential_profit: string;
  stores: StoreInventoryRow[];
}

export interface InventoryValuationResponse {
  status: string;
  message: string;
  data: InventoryValuation | null;
}

// ===== Formatter =====
export const rupiah = (value: string | number | null | undefined): string => {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  if (!Number.isFinite(n)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
};

export const numberId = (value: string | number | null | undefined): string =>
  Number(value ?? 0).toLocaleString("id-ID");

export const percentId = (value: number | null | undefined, digits = 1): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) return "0%";
  return `${value.toFixed(digits).replace(".", ",")}%`;
};
