// ===== Entity =====
// Master supplier dimiliki OWNER (lintas toko milik owner yang sama).
export interface Supplier {
  id: number;
  owner_id: number;
  store_id: number | null;
  code: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  tax_number: string | null;
  /** Termin pembayaran (hari). null = tunai. */
  payment_term_days: number | null;
  bank_account: string | null;
  is_active: boolean;
  notes: string | null;
  created_by: number | null;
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

export interface SupplierListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: OrderDirection;
  is_active?: boolean;
  owner_id?: number;
}

// ===== Request Body =====
export interface CreateSupplierDto {
  /** Toko asal pendaftaran (opsional). */
  store_id?: number | null;
  owner_id?: number | null;
  code: string;
  name: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  tax_number?: string | null;
  payment_term_days?: number | null;
  bank_account?: string | null;
  is_active?: boolean;
  notes?: string | null;
}

/** Update parsial: field yang tidak dikirim tidak diubah. */
export interface UpdateSupplierDto {
  code?: string;
  name?: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  tax_number?: string | null;
  payment_term_days?: number | null;
  bank_account?: string | null;
  is_active?: boolean;
  notes?: string | null;
}

export interface UpdateSupplierArgs {
  id: number;
  data: UpdateSupplierDto;
}

// ===== Response =====
export interface SupplierListResponse {
  status: string;
  data: Supplier[];
  pagination: Pagination;
}

export interface SupplierResponse {
  status: string;
  message: string;
  supplier: Supplier;
}

export interface SupplierMutationResponse {
  status: string;
  message: string;
}

export interface SupplierSummary {
  total: number;
  active: number;
  inactive: number;
}

export interface SupplierSummaryResponse {
  status: string;
  data: SupplierSummary;
}

export const MAX_PAYMENT_TERM_DAYS = 365;
