// ===== Entity =====
export interface Store {
  id: number;
  owner_id: number;
  name_store: string;
  addres_store: string;
  number_store: string;
  logo_store: string;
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

export interface StoreListParams {
  page?: number;
  page_size?: number;
  search?: string;
  store_id?: number;
  user_id?: number;
  /** Halaman transfer stok: MANAGER melihat seluruh toko milik owner-nya. */
  for_transfer?: boolean;
  order_by?: string; // contoh: "id", "name_store", "created_at"
  order_direction?: OrderDirection;
}

// ===== Request Body =====
export interface CreateStoreDto {
  addres_store: string;
  logo_store: string;
  name_store: string;
  number_store: string;
}

export type UpdateStoreDto = Partial<CreateStoreDto>;

export interface UpdateStoreArgs {
  id: number;
  data: UpdateStoreDto;
}

// ===== Response =====
export interface StoreListResponse {
  status: string;
  data: Store[];
  pagination: Pagination;
}

export interface StoreResponse {
  status: string;
  data: Store;
}

export interface DeleteStoreResponse {
  status: string;
}