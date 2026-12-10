// ===== Entity =====
export interface Category {
  id: number;
  category: string;
  status: string;
  /** Legacy: toko asal. Kategori master dimiliki owner, bukan satu toko. */
  store_id: number | null;
  /** Pemilik master category (role OWNER). */
  owner_id: number | null;
  /** Parent category untuk subcategory. */
  parent_id: number | null;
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

export interface CategoryListParams {
  page?: number;
  page_size?: number;
  search?: string;
  /** Legacy: validasi akses toko; data tetap level owner. */
  store_id?: number;
  /** Filter subcategory berdasarkan parent. */
  parent_id?: number;
  /** Filter pemilik master data (hanya SUPER_ADMIN). */
  owner_id?: number;
  order_by?: string; // contoh: "id", "category", "created_at"
  order_direction?: OrderDirection;
}

// ===== Request Body =====
export interface CreateCategoryDto {
  category: string;
  status: string;
  /** Legacy opsional; service mengabaikannya. */
  store_id?: number;
  /** Hanya SUPER_ADMIN yang boleh menentukan owner. */
  owner_id?: number;
  /** Parent category (subcategory). Harus milik owner yang sama. */
  parent_id?: number | null;
}

export type UpdateCategoryDto = Partial<CreateCategoryDto>;

export interface UpdateCategoryArgs {
  id: number;
  data: UpdateCategoryDto;
}

// ===== Response =====
export interface CategoryListResponse {
  status: string;
  data: Category[];
  pagination: Pagination;
}

export interface CategoryResponse {
  status: string;
  message?: string;
  /** Beberapa endpoint lama mengembalikan `data`. */
  data?: Category;
  /** Endpoint category saat ini mengembalikan `category`. */
  category?: Category;
}

export interface DeleteCategoryResponse {
  status: string;
}
