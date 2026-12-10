// ===== Pengeluaran toko (GET /store-expense) =====

export interface StoreExpense {
  id: number;
  store_id: number;
  /** Sesi kas yang membayar pengeluaran ini, jika ada. */
  cash_session_id: number | null;
  /** Tanggal pengeluaran, format "YYYY-MM-DD". */
  expense_date: string;
  category: string;
  description: string;
  /** Decimal dari backend dikirim sebagai string. */
  amount: string;
  notes: string | null;
  created_by: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface StoreExpenseListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
  store_id?: number;
  category?: string;
  /** Awal periode "YYYY-MM-DD", inklusif. */
  start_date?: string;
  /** Akhir periode "YYYY-MM-DD", inklusif. */
  end_date?: string;
}

export interface StoreExpensePagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface StoreExpenseListResponse {
  status: string;
  data: StoreExpense[];
  pagination: StoreExpensePagination;
}

export interface StoreExpenseCategorySummary {
  category: string;
  total_amount: string;
  count: number;
}

export interface StoreExpenseSummary {
  total_amount: string;
  total_count: number;
  average_amount: string;
  by_category: StoreExpenseCategorySummary[];
}

export interface StoreExpenseSummaryParams {
  store_id?: number;
  category?: string;
  start_date?: string;
  end_date?: string;
}

export interface StoreExpenseSummaryResponse {
  status: string;
  data: StoreExpenseSummary;
}

export interface CreateStoreExpenseDto {
  store_id: number;
  expense_date: string;
  category: string;
  description: string;
  amount: string;
  notes?: string | null;
  /** Sesi kas pembayar; kirim null jika tidak dibayar dari kas. */
  cash_session_id?: number | null;
}

export type UpdateStoreExpenseDto = Omit<CreateStoreExpenseDto, "store_id">;

export interface UpdateStoreExpenseArgs {
  id: number;
  data: UpdateStoreExpenseDto;
}

export interface StoreExpenseResponse {
  status: string;
  message: string;
  expense?: StoreExpense;
}

export interface DeleteStoreExpenseResponse {
  status: string;
  message: string;
}

// ===== Kategori umum (bisa diketik bebas lewat datalist) =====
export const EXPENSE_CATEGORIES = [
  "Operasional",
  "Gaji Karyawan",
  "Sewa Tempat",
  "Listrik & Air",
  "Internet",
  "Transportasi",
  "Pembelian Barang",
  "Perawatan",
  "Lainnya",
] as const;
