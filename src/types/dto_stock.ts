// ==================== INPUT ====================

export interface AddStockDto {
  store_id: number;
  product_id: number;
  quantity: number;
  min_stock?: number; // hanya dipakai saat baris stok baru dibuat
  reference_id?: number;
  notes?: string;
}

export type ReduceReason = "SALE" | "DAMAGED" | "EXPIRED" | "LOST";

export interface ReduceStockDto {
  store_id: number;
  product_id: number;
  quantity: number;
  reason: ReduceReason;
  reference_id?: number;
  notes?: string;
}

export interface AdjustStockDto {
  store_id: number;
  product_id: number;
  new_stock: number; // jumlah fisik hasil hitung
  reference_id?: number;
  notes?: string;
}

export interface UpdateMinStockDto {
  store_id: number;
  product_id: number;
  min_stock: number;
}

// ==================== OUTPUT ====================

export interface StockBalance {
  store_id: number;
  product_id: number;
  stock: number;
  min_stock: number;
}

export interface Stock {
  id: number;
  store_id: number;
  product_id: number;
  product_name: string;
  sku: string;
  barcode: string;
  /** Gambar master product (opsional). */
  image_url: string | null;
  selling_price: string | number | null;
  stock: number;
  min_stock: number;
  updated_at: string | null;
}

export type MovementType = "IN" | "OUT" | "ADJUST";

export interface StockMovement {
  id: number;
  store_id: number;
  product_id: number;
  movement_type: MovementType;
  quantity: number;
  reference_type: string;
  reference_id: number;
  notes: string;
  created_by: number;
  created_at: string | null;
}

export interface PaginationMeta {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// ==================== RESPONSE ====================

export interface StockBalanceResponse {
  status: string;
  message: string;
  data?: StockBalance;
}

export interface StockListResponse {
  status: string;
  data: Stock[];
  pagination: PaginationMeta;
}

export interface MovementListResponse {
  status: string;
  data: StockMovement[];
  pagination: PaginationMeta;
}

// ==================== QUERY PARAMS ====================

export interface StockListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string; // name | sku | stock | updated_at
  order_direction?: "asc" | "desc";
  store_id?: number;
  low_stock?: boolean;
}

export interface MovementListParams {
  page?: number;
  page_size?: number;
  store_id?: number;
  product_id?: number;
  movement_type?: MovementType;
  order_direction?: "asc" | "desc";
}