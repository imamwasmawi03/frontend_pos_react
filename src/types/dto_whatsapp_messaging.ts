// Tipe fitur messaging WhatsApp (cerminan `src/dtos/dto_whatsapp_messaging.rs`).
//
// Semua operasi bersifat per toko. `store_id` di body/query hanyalah permintaan;
// backend tetap memvalidasinya terhadap scope user. Pengiriman selalu lewat
// antrean (RabbitMQ / in-process), bukan koneksi langsung per request.

import type { PaginationMeta } from "./dto_whatsapp";

export type MessageAudience = "ALL" | "MEMBERS" | "BIRTHDAY" | "INACTIVE" | "CUSTOM";

export type TemplateCategory =
  | "RECEIPT"
  | "REMINDER"
  | "PROMO"
  | "FOLLOW_UP"
  | "CUSTOM";

export type BroadcastStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "QUEUED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type CampaignStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED";

export type ReminderStatus =
  | "SCHEDULED"
  | "QUEUED"
  | "SENT"
  | "FAILED"
  | "CANCELLED";

export type RecipientStatus = "PENDING" | "QUEUED" | "SENT" | "FAILED" | "SKIPPED";

export type ReminderRecurrence = "NONE" | "DAILY" | "WEEKLY" | "MONTHLY";

// ==================== RESPONS UMUM ====================

export interface MessagingResponseOutput {
  status: string;
  message: string;
}

export interface QueuedOutput extends MessagingResponseOutput {
  /** Jumlah job yang berhasil dimasukkan ke antrean. */
  queued: number;
  /** `rabbitmq` atau `in-process`. */
  backend: string;
}

// ==================== TEMPLATE ====================

export interface TemplateData {
  id: number;
  store_id: number;
  name: string;
  category: TemplateCategory | string;
  body: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTemplateDto {
  store_id?: number | null;
  name: string;
  category?: TemplateCategory | string;
  body: string;
  is_active?: boolean;
}

export interface UpdateTemplateDto {
  name?: string;
  category?: TemplateCategory | string;
  body?: string;
  is_active?: boolean;
}

export interface UpdateTemplateArgs {
  id: number;
  data: UpdateTemplateDto;
}

export interface TemplateQueryParams {
  store_id?: number;
  search?: string;
  category?: string;
  active_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface TemplateListOutput {
  status: string;
  data: TemplateData[];
  pagination: PaginationMeta;
}

export interface TemplateResponse {
  status: string;
  message: string;
  data: TemplateData;
}

// ==================== QUERY UMUM ====================

export interface MessagingQueryParams {
  store_id?: number;
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface RecipientQueryParams {
  status?: string;
  page?: number;
  page_size?: number;
}

// ==================== BROADCAST ====================

export interface BroadcastData {
  id: number;
  store_id: number;
  name: string;
  template_id: number | null;
  message_body: string;
  audience: MessageAudience | string;
  status: BroadcastStatus | string;
  session_id: number | null;
  scheduled_at: string | null;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateBroadcastDto {
  store_id?: number | null;
  name: string;
  template_id?: number | null;
  message_body?: string | null;
  audience?: MessageAudience | string;
  session_id?: number | null;
  scheduled_at?: string | null;
  send_now?: boolean;
  customer_ids?: number[] | null;
}

export interface BroadcastListOutput {
  status: string;
  data: BroadcastData[];
  pagination: PaginationMeta;
}

export interface BroadcastResponse {
  status: string;
  message: string;
  data: BroadcastData;
}

export interface BroadcastRecipientData {
  id: number;
  broadcast_id: number;
  store_id: number;
  customer_id: number | null;
  phone_number: string;
  status: RecipientStatus | string;
  attempts: number;
  error_message: string | null;
  message_log_id: number | null;
  sent_at: string | null;
  created_at: string;
}

export interface BroadcastRecipientListOutput {
  status: string;
  data: BroadcastRecipientData[];
  pagination: PaginationMeta;
}

// ==================== CAMPAIGN ====================

export interface CampaignData {
  id: number;
  store_id: number;
  name: string;
  template_id: number | null;
  message_body: string;
  audience: MessageAudience | string;
  status: CampaignStatus | string;
  session_id: number | null;
  scheduled_at: string | null;
  throttle_per_minute: number;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCampaignDto {
  store_id?: number | null;
  name: string;
  template_id?: number | null;
  message_body?: string | null;
  audience?: MessageAudience | string;
  session_id?: number | null;
  scheduled_at?: string | null;
  send_now?: boolean;
  customer_ids?: number[] | null;
  throttle_per_minute?: number;
}

export interface CampaignListOutput {
  status: string;
  data: CampaignData[];
  pagination: PaginationMeta;
}

export interface CampaignResponse {
  status: string;
  message: string;
  data: CampaignData;
}

export interface CampaignRecipientData {
  id: number;
  campaign_id: number;
  store_id: number;
  customer_id: number | null;
  phone_number: string;
  status: RecipientStatus | string;
  attempts: number;
  error_message: string | null;
  message_log_id: number | null;
  sent_at: string | null;
  created_at: string;
}

export interface CampaignRecipientListOutput {
  status: string;
  data: CampaignRecipientData[];
  pagination: PaginationMeta;
}

// ==================== REMINDER ====================

export interface ReminderData {
  id: number;
  store_id: number;
  customer_id: number | null;
  phone_number: string;
  template_id: number | null;
  message_body: string;
  remind_at: string;
  status: ReminderStatus | string;
  recurrence: ReminderRecurrence | string;
  attempts: number;
  error_message: string | null;
  message_log_id: number | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateReminderDto {
  store_id?: number | null;
  /** Bila diisi dan `phone_number` kosong, nomor diambil dari pelanggan. */
  customer_id?: number | null;
  phone_number?: string | null;
  template_id?: number | null;
  message_body?: string | null;
  /** RFC3339, mis. `2026-12-25T09:00:00+07:00`. */
  remind_at: string;
  recurrence?: ReminderRecurrence | string;
}

export interface UpdateReminderDto {
  customer_id?: number | null;
  phone_number?: string | null;
  template_id?: number | null;
  message_body?: string | null;
  remind_at?: string | null;
  recurrence?: ReminderRecurrence | string;
}

export interface UpdateReminderArgs {
  id: number;
  data: UpdateReminderDto;
}

export interface ReminderListOutput {
  status: string;
  data: ReminderData[];
  pagination: PaginationMeta;
}

export interface ReminderResponse {
  status: string;
  message: string;
  data: ReminderData;
}

// ==================== ORDER DARI CHAT WHATSAPP ====================
//
// Order dibuat otomatis saat pelanggan menyelesaikan percakapan `#order` +
// `#ya` di WhatsApp toko. Dashboard hanya menampilkan, mengonfirmasi
// pembayaran, atau membatalkan (stok dikembalikan).

export type WhatsAppOrderStatus = "PENDING" | "COMPLETED" | "CANCELLED" | string;

export interface WhatsAppOrderItem {
  id: number;
  product_id: number;
  product_name: string;
  price: string | null;
  qty: number;
  subtotal: string | null;
}

export interface WhatsAppOrderData {
  id: number;
  order_id: number;
  store_id: number;
  session_id: number;
  customer_id: number | null;
  phone_number: string;
  push_name: string | null;
  order_number: string;
  status: WhatsAppOrderStatus;
  payment_status: string;
  subtotal: string | null;
  total: string | null;
  items: WhatsAppOrderItem[];
  created_at: string;
  updated_at: string;
}

export interface WhatsAppOrderQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  /** PENDING | COMPLETED | CANCELLED */
  status?: string;
  store_id?: number;
}

export interface WhatsAppOrderListOutput {
  status: string;
  data: WhatsAppOrderData[];
  pagination: PaginationMeta;
}

export interface WhatsAppOrderResponse {
  status: string;
  message: string;
  data: WhatsAppOrderData;
}

