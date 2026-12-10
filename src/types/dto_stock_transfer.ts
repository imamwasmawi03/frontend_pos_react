// ==================== STATUS ====================

/**
 * Alur dokumen transfer stok:
 *
 * PENDING ──send──> IN_TRANSIT ──receive──> RECEIVED
 *    │
 *    └──cancel──> CANCELLED
 */
export type StockTransferStatus =
  | "PENDING"
  | "IN_TRANSIT"
  | "RECEIVED"
  | "CANCELLED";

// ==================== INPUT ====================

export interface CreateStockTransferItemDto {
  product_id: number;
  quantity: number;
}

export interface CreateStockTransferDto {
  from_store_id: number;
  to_store_id: number;
  notes?: string;
  items: CreateStockTransferItemDto[];
}

export interface ReceiveStockTransferItemDto {
  product_id: number;
  /** Jumlah yang benar-benar diterima (boleh kurang dari jumlah dikirim). */
  received_quantity: number;
}

export interface ReceiveStockTransferDto {
  /** Kosong = semua item dianggap diterima penuh. */
  items: ReceiveStockTransferItemDto[];
  notes?: string;
}

// ==================== OUTPUT ====================

export interface StockTransferItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  quantity: number;
  received_quantity: number;
}

export interface StockTransfer {
  id: number;
  reference_number: string;
  from_store_id: number;
  from_store_name: string;
  to_store_id: number;
  to_store_name: string;
  status: StockTransferStatus;
  notes: string | null;
  created_by: number;
  approved_by: number | null;
  created_at: string | null;
  updated_at: string | null;
  items: StockTransferItem[];
  total_quantity: number;
  total_received_quantity: number;
}

export interface StockTransferPaginationMeta {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// ==================== RESPONSE ====================

export interface StockTransferListResponse {
  status: string;
  data: StockTransfer[];
  pagination: StockTransferPaginationMeta;
}

export interface StockTransferResponse {
  status: string;
  message: string;
  data?: StockTransfer;
}

// ==================== QUERY PARAMS ====================

export interface StockTransferListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
  status?: StockTransferStatus;
  from_store_id?: number;
  to_store_id?: number;
}