// Tipe integrasi WhatsApp (cerminan `src/dtos/dto_whatsapp.rs` di backend).
//
// Kredensial sesi tidak pernah dikirim ke klien; hanya metadata akun, status,
// QR (lewat WebSocket), riwayat pengiriman, dan pengaturan notifikasi toko.

export type WhatsAppSessionStatus =
  | "CREATED"
  | "INITIALIZING"
  | "WAITING_FOR_QR"
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTED"
  | "RECONNECTING"
  | "LOGGED_OUT"
  | "ERROR";

export interface WhatsAppSession {
  id: number;
  store_id: number;
  name: string;
  phone_number: string | null;
  status: WhatsAppSessionStatus | string;
  is_default: boolean;
  enabled: boolean;
  push_name: string | null;
  last_error: string | null;
  last_connected_at: string | null;
  last_disconnected_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginationMeta {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface SessionListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
}

export interface SessionListResponse {
  status: string;
  data: WhatsAppSession[];
  pagination: PaginationMeta;
}

export interface SessionResponse {
  status: string;
  message: string;
  session?: WhatsAppSession;
}

export interface MessageResponse {
  status: string;
  message: string;
}

export interface CreateSessionDto {
  store_id?: number | null;
  name: string;
  is_default?: boolean;
}

export interface UpdateSessionDto {
  name?: string;
  is_default?: boolean;
  enabled?: boolean;
}

export interface UpdateSessionArgs extends UpdateSessionDto {
  id: number;
}

export interface ConnectResult {
  status: string;
  message: string;
  session_id: number;
  session_status: string;
  already_running: boolean;
  phone_number: string | null;
}

export interface SessionStatusResponse {
  status: string;
  session_id: number;
  session_status: string;
  phone_number: string | null;
  last_error: string | null;
  worker_running: boolean;
}

// ==================== PENGIRIMAN ====================

export interface MessageLog {
  id: number;
  store_id: number;
  session_id: number | null;
  transaction_id: number | null;
  customer_id: number | null;
  recipient_phone: string;
  message_type: "RECEIPT" | "NOTIFICATION" | "MANUAL" | string;
  message_content: string;
  status: "PENDING" | "SENT" | "FAILED" | string;
  error_message: string | null;
  whatsapp_message_id: string | null;
  created_at: string;
  sent_at: string | null;
}

export interface SendReceiptDto {
  session_id?: number | null;
  phone_number?: string | null;
  force?: boolean;
}

export interface SendReceiptArgs {
  storeId: number;
  transactionId: number;
  body: SendReceiptDto;
}

export interface SendMessageDto {
  store_id?: number | null;
  session_id?: number | null;
  phone_number: string;
  message: string;
}

export interface SendResult {
  status: string;
  message: string;
  log: MessageLog;
}

export interface MessageLogParams {
  store_id?: number;
  session_id?: number;
  transaction_id?: number;
  message_type?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface MessageLogListResponse {
  status: string;
  data: MessageLog[];
  pagination: PaginationMeta;
}

// ==================== PENGATURAN ====================

export interface WhatsAppStoreSetting {
  id: number | null;
  store_id: number;
  receipt_enabled: boolean;
  sale_notification_enabled: boolean;
  refund_notification_enabled: boolean;
  default_session_id: number | null;
}

export interface SettingResponse {
  status: string;
  message: string;
  data: WhatsAppStoreSetting;
}

export interface UpdateSettingDto {
  store_id: number;
  receipt_enabled: boolean;
  sale_notification_enabled: boolean;
  refund_notification_enabled: boolean;
  default_session_id?: number | null;
}

// ==================== WEBSOCKET ====================

export type WhatsAppWsMessage =
  | {
      type: "ready";
      session_id: number;
      status: string;
      phone_number: string | null;
    }
  | { type: "qr"; session_id: number; code: string; timeout_secs: number }
  | {
      type: "status";
      session_id: number;
      status: string;
      error?: string | null;
    }
  | { type: "error"; message: string };
