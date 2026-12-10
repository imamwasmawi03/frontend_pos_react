export interface CartListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
}

export interface CartItem {
  id: number;
  product_id: number;
  product_name: string;
  /** Gambar master product (opsional). */
  image_url: string | null;
  price: number;
  qty: number;
  subtotal: number;
}

export interface Cart {
  id: number;
  total: number;
  // ...field lain dari backend
}

export interface CartListResponse {
  data: Cart[];
  // meta/pagination mengikuti ProductListResponse
}

export interface CartDetailResponse {
  data: Cart & { items: CartItem[] };
}

export type CreateCartRequest = Record<string, never>; // ganti jika create butuh body

export interface AddCartItemRequest {
  product_id: number;
  qty: number;
}

export interface UpdateCartItemQtyRequest {
  qty: number;
}