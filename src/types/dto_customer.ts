// ===== Entity =====
export interface Customer {
  id: number;
  store_id: number;
  customer_code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  gender: string;
  date_of_birth: string; // format "YYYY-MM-DD"
  points: string;
  balance: string;
  credit_limit: string;
  is_active: string;
  is_member: boolean;
  membership_tier_id: number | null;
  /** Nomor keanggotaan unik per owner (null bila belum didaftarkan sebagai member). */
  membership_number?: string | null;
  created_at: string;
  updated_at: string;
}

// ===== Pagination =====
export interface Pagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// ===== Params =====
export type OrderDirection = "asc" | "desc";

export interface CustomerListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string; // contoh: "id", "name", "customer_code", "created_at"
  order_direction?: OrderDirection;
  store_id?: number; // opsional, jika backend mendukung filter per toko
}

// ===== Request Body =====
export interface CreateCustomerDto {
  store_id: number;
  customer_code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  gender: string;
  date_of_birth: string; // "YYYY-MM-DD"
  /** Diabaikan saat membuat pelanggan; saldo point dikelola via halaman Point. */
  points?: string;
  balance: string;
  credit_limit: string;
  is_active: string;
  is_member?: boolean;
  membership_tier_id?: number | null;
}

export type UpdateCustomerDto = Partial<CreateCustomerDto>;

export interface UpdateCustomerArgs {
  id: number;
  data: UpdateCustomerDto;
}

// ===== Response =====
export interface CustomerListResponse {
  status: string;
  data: Customer[];
  pagination: Pagination;
}

export interface CustomerResponse {
  status: string;
  data: Customer;
}

export interface DeleteCustomerResponse {
  status: string;
  message?: string;
}