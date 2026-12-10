// ===== Return & Refund (retur penjualan berdasarkan invoice) =====
// Decimal dari backend selalu dikirim sebagai string.

export type ReturnStatus = "PENDING" | "APPROVED" | "REJECTED";

/** Kondisi barang kembali: menentukan kolom stok tujuan saat disetujui. */
export type ReturnItemCondition = "RESTOCK" | "QUARANTINE" | "DAMAGED";

export const RETURN_ITEM_CONDITIONS: ReturnItemCondition[] = [
  "RESTOCK",
  "QUARANTINE",
  "DAMAGED",
];

export const RETURN_CONDITION_LABEL: Record<ReturnItemCondition, string> = {
  RESTOCK: "Layak Jual",
  QUARANTINE: "Karantina",
  DAMAGED: "Rusak",
};

export const RETURN_CONDITION_HINT: Record<ReturnItemCondition, string> = {
  RESTOCK: "Barang kembali ke stok tersedia dan bisa dijual lagi.",
  QUARANTINE: "Barang masuk stok karantina menunggu pemeriksaan.",
  DAMAGED: "Barang masuk stok rusak dan tidak dijual.",
};

export const RETURN_STATUS_LABEL: Record<ReturnStatus, string> = {
  PENDING: "Menunggu Persetujuan",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

export const RETURN_STATUSES: ReturnStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
];

export interface ReturnItem {
  id: number;
  return_id: number;
  order_item_id: number;
  product_id: number;
  product_name: string;
  price: string;
  qty: number;
  subtotal: string;
  condition: ReturnItemCondition | string;
  notes: string | null;
  invoice_qty: number;
  returned_before_qty: number;
  returnable_qty: number;
}

export interface CashRefundRecord {
  cash_transaction_id: number | null;
  session_id: number | null;
  amount: string;
}

export interface SalesReturn {
  id: number;
  return_number: string;
  store_id: number;
  store_name: string;
  order_id: number;
  order_number: string;
  status: ReturnStatus | string;
  total_amount: string;
  refund_amount: string;
  refund_method_id: string | null;
  reason: string;
  notes: string | null;
  created_by: number;
  created_by_name: string | null;
  approved_by: number | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  cash_refund: CashRefundRecord | null;
  /** Point member yang dibatalkan karena retur (prorata). */
  points_reversed?: string | null;
  /** Point hasil redeem yang dikembalikan ke saldo member. */
  redeem_reversed?: string | null;
  created_at: string;
  updated_at: string;
  items: ReturnItem[];
}

export interface InvoiceLookupOrder {
  id: number;
  order_number: string;
  store_id: number;
  store_name: string;
  status: string;
  payment_status: string;
  payment_method_id: string;
  total: string;
  customer_name: string | null;
  created_at: string | null;
}

export interface InvoiceReturnableItem {
  order_item_id: number;
  product_id: number;
  product_name: string;
  price: string;
  qty: number;
  subtotal: string;
  returned_qty: number;
  returnable_qty: number;
}

export interface InvoiceLookup {
  order: InvoiceLookupOrder;
  items: InvoiceReturnableItem[];
  returns: SalesReturn[];
  refundable_amount: string;
}

export interface AuditLog {
  id: number;
  module: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  store_id: number | null;
  user_id: number;
  user_name: string | null;
  description: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface ReturnPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// ===== Request =====

export interface CreateReturnItemDto {
  order_item_id: number;
  qty: number;
  condition: ReturnItemCondition;
  notes?: string | null;
}

export interface CreateReturnDto {
  invoice_number: string;
  reason: string;
  notes?: string | null;
  items: CreateReturnItemDto[];
}

export interface ApproveReturnDto {
  /** Kosong = kembalikan seluruh nilai barang yang diretur. */
  refund_amount?: string | null;
  /** Kosong = ikut metode pembayaran invoice. CASH dicatat di sesi kas. */
  refund_method_id?: string | null;
  notes?: string | null;
}

export interface RejectReturnDto {
  rejection_reason: string;
}

// ===== Query =====

export interface ReturnListParams {
  page?: number;
  page_size?: number;
  store_id?: number;
  status?: ReturnStatus;
  search?: string;
  start_date?: string;
  end_date?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
}

export interface AuditLogListParams {
  page?: number;
  page_size?: number;
  module?: string;
  action?: string;
  entity_type?: string;
  entity_id?: number;
  store_id?: number;
  user_id?: number;
  start_date?: string;
  end_date?: string;
}

// ===== Response =====

export interface ReturnResponse {
  status: string;
  message: string;
  data?: SalesReturn;
}

export interface ReturnListResponse {
  status: string;
  data: SalesReturn[];
  pagination: ReturnPagination;
}

export interface InvoiceLookupResponse {
  status: string;
  data: InvoiceLookup;
}

export interface AuditLogListResponse {
  status: string;
  data: AuditLog[];
  pagination: ReturnPagination;
}
