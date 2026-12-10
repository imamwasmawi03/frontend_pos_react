// GET /payment-method
export interface PaymentMethod {
  id: number;
  name: string;
  code: string;
  description: string;
  // Backend menyimpan boolean sebagai text: "true" / "false".
  is_active: string;
}

export interface PaymentMethodListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
  only_active?: boolean;
  /** Toko yang status aktifnya dipakai (wajib). */
  store_id: number;
}

export interface PaymentMethodPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface PaymentMethodListResponse {
  status: string;
  data: PaymentMethod[];
  pagination: PaymentMethodPagination;
}

export interface UpdatePaymentMethodArgs {
  id: number;
  /** Toko yang status aktifnya diubah. */
  store_id: number;
  is_active: boolean;
}

export interface UpdatePaymentMethodResponse {
  status: string;
  message: string;
  payment_method?: PaymentMethod;
}

/** Cek is_active yang dikirim backend (nilai teks: "Y" / "true" / "1" = aktif). */
export const isPaymentMethodActive = (method: PaymentMethod): boolean => {
  const v = String(method.is_active).trim().toLowerCase();
  return v === "true" || v === "y" || v === "yes" || v === "1";
};