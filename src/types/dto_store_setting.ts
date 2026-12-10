// Pengaturan pajak & struk per toko: GET/PUT /store-setting
export interface StoreSetting {
  /** Null bila toko belum pernah menyimpan pengaturan (masih default). */
  id: number | null;
  store_id: number;
  tax_enabled: boolean;
  /** Persen PPN, mis. 11 */
  tax_rate: number;
  service_enabled: boolean;
  /** Persen biaya layanan, mis. 5 */
  service_rate: number;
  /** "58mm" | "80mm" */
  paper_size: string;
  receipt_footer: string | null;
  show_logo: boolean;
  // Notifikasi (per toko)
  low_stock_alert: boolean;
  /** Batas unit stok dianggap menipis. */
  low_stock_limit: number;
  daily_report: boolean;
  new_order_sound: boolean;
}

export interface UpdateStoreSettingDto {
  store_id: number;
  tax_enabled: boolean;
  tax_rate: number;
  service_enabled: boolean;
  service_rate: number;
  paper_size: string;
  receipt_footer: string | null;
  show_logo: boolean;
  low_stock_alert: boolean;
  low_stock_limit: number;
  daily_report: boolean;
  new_order_sound: boolean;
}

export interface StoreSettingResponse {
  status: string;
  message: string;
  data?: StoreSetting;
}

/** Ukuran kertas struk -> lebar mm. */
export const paperWidthOf = (paperSize: string | undefined): 58 | 80 =>
  paperSize === "80mm" ? 80 : 58;
