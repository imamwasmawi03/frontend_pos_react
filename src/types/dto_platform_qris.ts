// Tipe mengikuti response API QRIS dinamis langganan (platform).
//
// - SUPER_ADMIN mengunggah satu gambar QRIS statis lewat
//   `/api/web/admin/subscription-qris`.
// - Owner melihat QR dinamis (nominal = total tagihan paket + PPN) pada modal
//   pembayaran `/subscribe` lewat `/api/web/subscribe/qris`.

// ===== Pengaturan QRIS platform (SUPER_ADMIN) =====

export interface PlatformQris {
  /** Path gambar QRIS statis (`/uploads/...`); null bila belum diunggah. */
  image_url: string | null;
  /** Nama merchant hasil decode QRIS. */
  merchant_name: string | null;
  /** Bila nonaktif, QR dinamis tidak dibuatkan untuk owner. */
  is_active: boolean;
  updated_at: string | null;
}

export interface ResponsePlatformQris {
  status: string;
  message: string;
  data?: PlatformQris | null;
}

export interface UpdatePlatformQrisDto {
  is_active: boolean;
}

export interface PlatformQrisMessageResponse {
  status: string;
  message: string;
}

// ===== QRIS modal pembayaran (/subscribe) =====

export interface SubscribeQrisQuery {
  plan_id: string;
  /** "bulanan" | "tahunan" */
  billing_cycle: string;
}

export interface SubscribeQris {
  plan_id: string;
  plan_name: string;
  billing_cycle: string;
  /** Harga paket sebelum pajak (Rupiah). */
  base_amount: number;
  /** PPN dari harga paket (Rupiah). */
  tax_amount: number;
  /** Nominal yang tertanam di QR (Rupiah). */
  total_amount: number;
  merchant_name: string | null;
  /** Gambar PNG hasil render QR dinamis (base64 tanpa prefix `data:`). */
  image_base64: string;
  /** Selalu "QRIS". */
  payment_method: string;
}

export interface ResponseSubscribeQris {
  status: string;
  message: string;
  data?: SubscribeQris | null;
}
