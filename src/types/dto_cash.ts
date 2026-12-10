// ===== Cash Management (Store-Level Cash Management) =====
// Decimal dari backend selalu dikirim sebagai string.

export type CashSessionStatus = "OPEN" | "CLOSED";

export type CashTransactionType =
  | "CASH_SALE"
  | "CASH_IN"
  | "CASH_OUT"
  | "EXPENSE"
  | "REFUND";

/** Tipe transaksi yang boleh dibuat manual dari UI.
 * `EXPENSE` tidak lagi manual: dibuat otomatis dari menu Pengeluaran. */
export const MANUAL_CASH_TRANSACTION_TYPES: CashTransactionType[] = [
  "CASH_IN",
  "CASH_OUT",
  "REFUND",
];

export const CASH_TRANSACTION_LABEL: Record<CashTransactionType, string> = {
  CASH_SALE: "Penjualan Tunai",
  CASH_IN: "Uang Masuk",
  CASH_OUT: "Uang Keluar",
  EXPENSE: "Pengeluaran",
  REFUND: "Refund",
};

export interface CashRegister {
  id: number;
  store_id: number;
  name: string;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface CashSession {
  id: number;
  store_id: number;
  cash_register_id: number;
  cashier_id: number;
  cashier_name: string | null;
  status: CashSessionStatus;
  opening_cash: string;
  total_cash_sales: string;
  total_cash_in: string;
  total_cash_out: string;
  total_expense: string;
  total_refund: string;
  expected_cash: string | null;
  actual_cash: string | null;
  cash_difference: string | null;
  opened_at: string;
  closed_at: string | null;
  closed_by: number | null;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
  transaction_count: number;
}

export interface CashTransaction {
  id: number;
  session_id: number;
  store_id: number;
  transaction_type: CashTransactionType;
  amount: string;
  description: string | null;
  reference_type: string | null;
  reference_id: number | null;
  created_by: number;
  created_by_name: string | null;
  created_at: string | null;
}

export interface CashSessionReport {
  session_id: number;
  store_id: number;
  cashier_id: number;
  cashier_name: string | null;
  status: CashSessionStatus;
  opened_at: string;
  closed_at: string | null;
  opening_cash: string;
  cash_sales: string;
  cash_in: string;
  cash_out: string;
  expense: string;
  refund: string;
  expected_cash: string;
  actual_cash: string | null;
  cash_difference: string | null;
  transaction_count: number;
  transactions: CashTransaction[];
}

export interface CashReportTotals {
  session_count: number;
  opening_cash: string;
  cash_sales: string;
  cash_in: string;
  cash_out: string;
  expense: string;
  refund: string;
  expected_cash: string;
  actual_cash: string;
  cash_difference: string;
}

export interface StoreCashReportRow extends CashReportTotals {
  store_id: number;
  store_name: string;
}

export interface StoreCashReport {
  totals: CashReportTotals;
  by_store: StoreCashReportRow[];
}

export interface CashPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface OpenCashSessionDto {
  store_id: number;
  opening_cash: string;
  notes?: string | null;
}

export interface CloseCashSessionDto {
  actual_cash: string;
  notes?: string | null;
}

export interface CreateCashTransactionDto {
  session_id: number;
  transaction_type: Exclude<CashTransactionType, "CASH_SALE">;
  amount: string;
  description?: string | null;
  reference_type?: string | null;
  reference_id?: number | null;
}

export interface CashSessionListParams {
  page?: number;
  page_size?: number;
  store_id?: number;
  cashier_id?: number;
  status?: CashSessionStatus;
  start_date?: string;
  end_date?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
}

export interface CashTransactionListParams {
  page?: number;
  page_size?: number;
  session_id?: number;
  store_id?: number;
  transaction_type?: CashTransactionType;
  start_date?: string;
  end_date?: string;
}

export interface CashReportParams {
  store_id?: number;
  start_date?: string;
  end_date?: string;
}

export interface ActiveSessionParams {
  store_id: number;
}

export interface CashRegisterListResponse {
  status: string;
  data: CashRegister[];
}

export interface CashSessionResponse {
  status: string;
  message: string;
  session?: CashSession;
}

export interface ActiveSessionResponse {
  status: string;
  data: CashSession | null;
}

export interface CashSessionListResponse {
  status: string;
  data: CashSession[];
  pagination: CashPagination;
}

export interface CashTransactionResponse {
  status: string;
  message: string;
  transaction?: CashTransaction;
}

export interface CashTransactionListResponse {
  status: string;
  data: CashTransaction[];
  pagination: CashPagination;
}

export interface CashSessionReportResponse {
  status: string;
  data: CashSessionReport;
}

export interface CashReportResponse {
  status: string;
  data: StoreCashReport;
}
