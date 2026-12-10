export interface StoreProduct {
  /** ID baris store_products (assignment + inventory + price). */
  id: number;
  store_id: number;
  owner_id: number | null;
  product_id: number;
  name: string;
  sku: string;
  barcode: string;
  /** Gambar master product (opsional). */
  image_url: string | null;
  category_id: number;
  /** Harga efektif POS: override toko, fallback harga master. */
  selling_price: string; // dari backend berupa string, mis. "3500"
  /** Harga master product. */
  base_price: string | null;
  /** Override harga khusus toko (null = memakai harga master). */
  override_price: string | null;
  stock: number;
  min_stock: number;
  is_low_stock: boolean;
  /** Assignment aktif: hanya produk aktif yang tampil di POS. */
  is_active: boolean;
}

export interface Pagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface StoreProductListResponse {
  status: string;
  data: StoreProduct[];
  pagination: Pagination;
}

export interface StoreProductQuery {
  /** ID toko (wajib) karena stok & harga bersifat per toko. */
  store_id: number;
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
  category_id?: number;
  only_in_stock?: boolean;
  low_stock?: boolean;
  /** Hanya untuk manajemen assignment (OWNER). */
  include_inactive?: boolean;
}

// ===== Assignment =====

export interface AssignStoreProductDto {
  store_id: number;
  product_id: number;
  /** Harga jual khusus toko. Kosong = memakai harga master. */
  selling_price?: string | null;
  min_stock?: number | null;
}

export interface BulkAssignStoreProductDto {
  store_id: number;
  product_ids: number[];
  selling_price?: string | null;
  min_stock?: number | null;
}

export interface UpdateStoreProductDto {
  selling_price?: string | null;
  /** Kembalikan ke harga master. */
  clear_price_override?: boolean;
  min_stock?: number | null;
  is_active?: boolean | null;
}

export interface StoreProductMutationResponse {
  status: string;
  message: string;
  data?: StoreProduct;
}

export interface BulkAssignResponse {
  status: string;
  message: string;
  assigned: number;
}

// ===== Params =====
export type OrderDirection = "asc" | "desc";

export interface ProductListParams {
  /** ID toko (wajib) karena stok & harga bersifat per toko. */
  store_id?: number;
  page?: number;
  page_size?: number;
  search?: string;
  category_id?: number;
  only_in_stock?: boolean; // hanya produk dengan stok > 0 (menu POS)
  order_by?: string; // contoh: "id", "name", "selling_price", "created_at"
  order_direction?: OrderDirection;
}
