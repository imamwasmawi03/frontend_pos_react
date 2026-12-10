// ===== Query Params =====
export interface ReportParams {
  /** Kosongkan (undefined) untuk semua toko */
  store_id?: number | null;
  /** Format YYYY-MM-DD */
  start_date?: string;
  /** Format YYYY-MM-DD, tanggal ini ikut dihitung */
  end_date?: string;
  /** Dipakai bila start/end kosong (default 7) */
  days?: number;
}

export interface ReportTransactionsParams extends ReportParams {
  search?: string;
  /** Kode metode pembayaran, mis. CASH / QRIS */
  payment_method_id?: string;
  page?: number;
  page_size?: number;
}

// ===== Report =====
export interface ReportSummary {
  total_sales: string;
  total_transactions: number;
  average_transaction: string;
  products_sold: number;
  sales_change_percentage: number | null;
  transactions_change_percentage: number | null;
  average_change_percentage: number | null;
  products_change_percentage: number | null;
}

export interface DailyReportPoint {
  date: string;
  total_sales: string;
  total_orders: number;
}

export interface TopProduct {
  product_id: number;
  product_name: string;
  qty: number;
  revenue: string;
}

export interface CategoryBreakdown {
  category_id: number | null;
  category_name: string;
  revenue: string;
  quantity: number;
  percentage: number;
}

export interface PaymentMethodBreakdown {
  payment_method_id: string;
  payment_method_name: string;
  revenue: string;
  transactions: number;
  percentage: number;
}

export interface ReportResult {
  start_date: string;
  end_date: string;
  summary: ReportSummary;
  daily: DailyReportPoint[];
  top_products: TopProduct[];
  categories: CategoryBreakdown[];
  payment_methods: PaymentMethodBreakdown[];
}

export interface ReportResponse {
  status: string;
  message: string;
  data: ReportResult | null;
}

// ===== Transactions =====
export interface TransactionLine {
  product_id: number;
  product_name: string;
  qty: number;
  price: string;
  subtotal: string;
}

export interface ReportTransaction {
  id: number;
  order_number: string;
  created_at: string | null;
  store_id: number;
  customer: string;
  payment_method_id: string;
  payment_method_name: string;
  status: string;
  payment_status: string;
  total: string;
  items: TransactionLine[];
}

export interface PaginationMeta {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ReportTransactionsResponse {
  status: string;
  message: string;
  data: ReportTransaction[];
  pagination: PaginationMeta;
}