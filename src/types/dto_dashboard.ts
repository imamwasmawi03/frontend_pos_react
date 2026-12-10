// ===== Query Params =====
export interface DashboardParams {
  /** Kosongkan (undefined) untuk semua toko */
  store_id?: number | null;
  /** Format YYYY-MM-DD */
  start_date?: string;
  /** Format YYYY-MM-DD, tanggal ini ikut dihitung */
  end_date?: string;
}

// ===== Summary =====
export interface StoreContribution {
  store_id: number;
  store_name: string;
  total_sales: string;
  /** Persen dari penjualan semua toko */
  percentage: number;
}

export interface DashboardSummary {
  total_sales: string;
  total_orders: number;
  products_sold: number;
  total_stores: number;
  /** Total penjualan semua toko (juta Rupiah) */
  total_sales_all_stores_million: number;
  /** null bila tidak ada data pembanding */
  sales_change_percentage: number | null;
  orders_change_percentage: number | null;
  products_change_percentage: number | null;
  store_contributions: StoreContribution[];
}

export interface SummaryResponse {
  status: string;
  message: string;
  data: DashboardSummary | null;
}

// ===== Store Performance (Table) =====
export interface StorePerformance {
  store_id: number;
  store_name: string;
  address: string;
  owner_id: number;
  manager: string | null;
  total_orders: number;
  products_sold: number;
  total_sales: string;
  percentage: number;
  average_order_value: string;
}

export interface StorePerformanceResponse {
  status: string;
  message: string;
  data: StorePerformance[] | null;
}

// ===== Sales Trend (Chart) =====
export interface DailySalesPoint {
  /** Format YYYY-MM-DD waktu toko (WIB) */
  date: string;
  /** Label singkat: Sen, Sel, Rab, ... */
  day: string;
  total_sales: string;
  total_orders: number;
  /** Penjualan dalam juta Rupiah untuk chart */
  sales_million: number;
}

export interface SalesTrend {
  start_date: string;
  end_date: string;
  points: DailySalesPoint[];
}

export interface SalesTrendResponse {
  status: string;
  message: string;
  data: SalesTrend | null;
}