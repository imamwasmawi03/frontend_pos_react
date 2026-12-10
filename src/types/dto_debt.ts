// Tipe data hutang pelanggan (piutang/kasbon) & cicilan.
// Backend menyimpan nominal sebagai `Decimal`, sehingga JSON-nya berupa string
// (mis. "75000.00"). Gunakan `Number(...)` saat menghitung/menampilkan.

export type DebtStatus = "UNPAID" | "PARTIAL" | "PAID" | "CANCELLED";

export const DEBT_STATUS_LABEL: Record<DebtStatus, string> = {
  UNPAID: "Belum Dibayar",
  PARTIAL: "Dicicil",
  PAID: "Lunas",
  CANCELLED: "Dibatalkan",
};

// ===== Entity =====
export interface Debt {
  id: number;
  store_id: number;
  owner_id: number | null;
  customer_id: number;
  customer_name: string;
  customer_phone: string | null;
  order_id: number | null;
  debt_number: string;
  principal_amount: string;
  paid_amount: string;
  remaining_amount: string;
  status: DebtStatus;
  due_date: string | null;
  installment_count: number | null;
  installment_amount: string | null;
  note: string | null;
  created_by: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface DebtPayment {
  id: number;
  debt_id: number;
  store_id: number;
  amount: string;
  payment_method_id: string;
  reference_number: string | null;
  note: string | null;
  paid_at: string | null;
  created_by: number;
  created_at: string | null;
}

export interface DebtDetail {
  debt: Debt;
  payments: DebtPayment[];
  /** Jumlah pembayaran/cicilan yang sudah masuk. */
  paid_installments: number;
  /** Sisa cicilan bila rencana cicilan diisi. */
  remaining_installments: number | null;
  is_overdue: boolean;
}

export interface DebtSummary {
  total_debts: number;
  total_principal: string;
  total_paid: string;
  total_remaining: string;
  unpaid_count: number;
  partial_count: number;
  paid_count: number;
  cancelled_count: number;
  overdue_count: number;
}

// ===== Pagination =====
export interface DebtPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// ===== Query params =====
export interface DebtListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
  store_id?: number;
  customer_id?: number;
  status?: DebtStatus;
  overdue_only?: boolean;
}

// ===== Request body =====
export interface CreateDebtDto {
  store_id: number;
  customer_id: number;
  order_id?: number | null;
  principal_amount: number;
  due_date?: string | null;
  installment_count?: number | null;
  installment_amount?: number | null;
  note?: string | null;
  /** Pembayaran awal (opsional) yang langsung dicatat saat hutang dibuat. */
  initial_payment?: number | null;
  payment_method_id?: string | null;
}

export interface UpdateDebtDto {
  due_date?: string | null;
  installment_count?: number | null;
  installment_amount?: number | null;
  note?: string | null;
  /** Satu-satunya perubahan status manual yang diizinkan backend. */
  status?: "CANCELLED";
}

export interface UpdateDebtArgs {
  id: number;
  data: UpdateDebtDto;
}

export interface CreateDebtPaymentDto {
  amount: number;
  payment_method_id?: string | null;
  reference_number?: string | null;
  note?: string | null;
  paid_at?: string | null;
}

export interface RecordDebtPaymentArgs {
  id: number;
  data: CreateDebtPaymentDto;
}

// ===== Response =====
export interface DebtListResponse {
  status: string;
  data: Debt[];
  pagination: DebtPagination;
}

export interface DebtSummaryResponse {
  status: string;
  message: string;
  data: DebtSummary;
}

export interface DebtDetailResponse {
  status: string;
  message: string;
  data: DebtDetail;
}

export interface DebtPaymentListResponse {
  status: string;
  data: DebtPayment[];
  pagination: DebtPagination;
}

export interface DebtMutationResponse {
  status: string;
  message: string;
  debt?: Debt;
}

export interface DebtPaymentResponse {
  status: string;
  message: string;
  payment?: DebtPayment;
  debt?: Debt;
}

export interface DebtDeleteResponse {
  status: string;
  message: string;
}
