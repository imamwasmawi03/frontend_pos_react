// ===== Enum / Union Types =====
export type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "UNPAID" | "PAID" | "REFUNDED" | "FAILED";

// Contoh dari data: "CASH". Tambahkan sesuai metode yang ada di backend.
export type PaymentMethodId = "CASH" | "QRIS" | "TRANSFER" | (string & {});

// ===== Entity =====
export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  price: string; // harga dikirim sebagai string
  qty: number;
  subtotal: string;
  /** Nominal diskon produk/grup untuk baris ini (informasi). */
  discount_amount?: string | null;
  discount_id?: number | null;
  discount_name?: string | null;
  created_at: string;
  updated_at: string;
}



export interface Order {
  id: number;
  user_id: number;
  store_id: number;
  order_number: string;
  status: OrderStatus;
  subtotal: string;
  shipping_cost: string;
  discount: string;
  discount_id?: number | null;
  discount_name?: string | null;
  customer_id?: number | null;
  member_discount?: string | null;
  membership_tier_name?: string | null;
  points_earned?: string | null;
  tax_amount?: string;
  service_charge?: string;
  total: string;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  payment_method_id: PaymentMethodId;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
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

export interface OrderListParams {
  page?: number;
  page_size?: number;
  search?: string; // contoh: order_number atau shipping_name
  store_id?: number; // filter berdasarkan toko yang dipilih
  user_id?: number;
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  payment_method_id?: PaymentMethodId;
  start_date?: string; // format ISO, contoh: "2026-11-01"
  end_date?: string;
  order_by?: string; // contoh: "id", "total", "created_at"
  order_direction?: OrderDirection;
}

// ===== Request Body =====
export interface CreateOrderItemDto {
  product_id: number;
  qty: number;
}

export interface CreateOrderDto {
  store_id: number;
  items: CreateOrderItemDto[];
  payment_method_id: PaymentMethodId;
  payment_status?: PaymentStatus;
  shipping_name?: string;
  shipping_phone?: string;
  shipping_address?: string;
  shipping_cost?: string; // harga dikirim sebagai string
  discount?: string; // harga dikirim sebagai string
}

export interface UpdateOrderDto {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  payment_method_id?: PaymentMethodId;
  shipping_name?: string;
  shipping_phone?: string;
  shipping_address?: string;
  shipping_cost?: string;
  discount?: string;
}

export interface UpdateOrderArgs {
  id: number;
  data: UpdateOrderDto;
}

// ===== Response =====
export interface OrderListResponse {
  status: string;
  data: Order[];
  pagination: Pagination;
}

export interface OrderResponse {
  status: string;
  message?: string;
  data?: Order;
}

export interface DeleteOrderResponse {
  status: string;
  message?: string;
}