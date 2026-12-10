// Pengaturan QRIS dinamis per toko: GET/POST/PUT/DELETE /store-qris
export interface StoreQris {
  /** Toko yang memiliki pengaturan QRIS. */
  store_id: number;
  /** Path gambar QRIS asli (`/uploads/...`); null bila belum diunggah. */
  image_url: string | null;
  /** Nama merchant hasil decode QRIS. */
  merchant_name: string | null;
  /** Bila nonaktif, QRIS tidak otomatis dikirim ke order WhatsApp. */
  is_active: boolean;
  /** Bila aktif, QR dinamis tampil di modal pembayaran kasir (POS). */
  pos_enabled: boolean;
  updated_at: string | null;
}

export interface StoreQrisResponse {
  status: string;
  message: string;
  data?: StoreQris;
}

export interface UpdateStoreQrisDto {
  store_id: number;
  is_active: boolean;
  pos_enabled: boolean;
}

/** QR dinamis siap tampil di kasir. */
export interface StoreQrisQr {
  store_id: number;
  /** Nominal final yang tertanam di QR (rupiah bulat). */
  amount: string;
  merchant_name: string | null;
  /** Gambar PNG yang sudah di-encode base64 (tanpa prefix `data:`). */
  image_base64: string;
}

export interface StoreQrisQrResponse {
  status: string;
  message: string;
  data?: StoreQrisQr | null;
}

export interface StoreQrisMessageResponse {
  status: string;
  message: string;
}
