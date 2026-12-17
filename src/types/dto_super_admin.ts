// Tipe data dashboard SUPER_ADMIN (lintas tenant).
//
// Semua endpoint berada di `/api/web/super-admin/*` dan hanya bisa diakses
// oleh role SUPER_ADMIN.

export interface RegistrantItem {
  id: number;
  full_name: string;
  email: string;
  /** Status akun: PENDING, ACTIVE, atau INACTIVE. */
  status: string;
  store_count: number;
  created_at: string;
}

export interface RegisteredStoreItem {
  id: number;
  name_store: string;
  addres_store: string;
  number_store: string;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  owner_status: string;
  created_at: string | null;
}

export interface SubscriberItem {
  /** ID tagihan langganan terbaru (dipakai tombol konfirmasi). */
  subscription_id: number;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  /** Status akun pemilik: PENDING, ACTIVE, atau INACTIVE. */
  owner_status: string;
  store_count: number;
  invoice_number: string;
  plan_name: string;
  /** bulanan atau tahunan */
  billing_cycle: string;
  /** PAID atau PENDING */
  payment_status: string;
  total_amount: number;
  period_start: string | null;
  period_end: string | null;
  /** Sisa hari masa aktif (0 bila sudah berakhir). */
  days_left: number;
  is_active: boolean;
  subscribed_at: string;
}

export interface SuperAdminSummary {
  total_registrants: number;
  pending_registrants: number;
  total_stores: number;
  active_subscriptions: number;
  total_revenue: number;
  recent_registrants: RegistrantItem[];
  recent_stores: RegisteredStoreItem[];
}

export interface SuperAdminPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface SuperAdminSummaryResponse {
  status: string;
  message: string;
  data: SuperAdminSummary;
}

export interface RegistrantsResponse {
  status: string;
  data: RegistrantItem[];
  pagination: SuperAdminPagination;
}

export interface RegisteredStoresResponse {
  status: string;
  data: RegisteredStoreItem[];
  pagination: SuperAdminPagination;
}

export interface SubscribersResponse {
  status: string;
  message: string;
  data: SubscriberItem[];
  pagination: SuperAdminPagination;
}

/** Hasil konfirmasi pembayaran langganan oleh SUPER_ADMIN. */
export interface ConfirmSubscriptionData {
  plan_id: string;
  plan_name: string;
  billing_cycle: string;
  period_end: string;
  days_left: number;
  period_days: number;
}

export interface ConfirmSubscriptionResponse {
  status: string;
  message: string;
  data: ConfirmSubscriptionData | null;
}

// ==================== TRANSACTION OVERVIEW ====================

export interface GlobalTransactionItem {
  id: number;
  order_number: string;
  store_id: number;
  store_name: string;
  total: number;
  /** COMPLETED, CANCELLED, dll. */
  status: string;
  /** PAID atau PENDING */
  payment_status: string;
  created_at: string | null;
}

export interface StoreTransactionTotal {
  store_id: number;
  store_name: string;
  transactions: number;
  revenue: number;
}

export interface DailyTransactionPoint {
  /** Format YYYY-MM-DD (WIB) */
  date: string;
  transactions: number;
  revenue: number;
}

export interface TransactionOverview {
  total_transactions: number;
  paid_transactions: number;
  pending_transactions: number;
  cancelled_transactions: number;
  total_revenue: number;
  products_sold: number;
  average_order_value: number;
  today_transactions: number;
  today_revenue: number;
  active_stores: number;
  recent_transactions: GlobalTransactionItem[];
  store_totals: StoreTransactionTotal[];
  daily_trend: DailyTransactionPoint[];
}

export interface TransactionOverviewResponse {
  status: string;
  message: string;
  data: TransactionOverview;
}

// ==================== SYSTEM MONITORING ====================

export interface ComponentStatus {
  /** online, degraded, atau offline. */
  status: string;
  latency_ms: number | null;
  detail: string | null;
}

export interface SystemErrorItem {
  timestamp: string | null;
  message: string;
}

export interface SystemMonitoring {
  server: ComponentStatus;
  api: ComponentStatus;
  database: ComponentStatus;
  redis: ComponentStatus;
  version: string;
  environment: string;
  uptime_seconds: number;
  started_at: string;
  current_time: string;
  error_count_today: number;
  recent_errors: SystemErrorItem[];
}

export interface SystemMonitoringResponse {
  status: string;
  message: string;
  data: SystemMonitoring;
}

export interface RegistrantParams {
  page?: number;
  page_size?: number;
  search?: string;
  /** Filter status akun, mis. PENDING atau ACTIVE. */
  status?: string;
}

export interface RegisteredStoreParams {
  page?: number;
  page_size?: number;
  search?: string;
}

export interface SubscriberParams {
  page?: number;
  page_size?: number;
  /** Cari nama/email pemilik, nomor invoice, atau nama paket. */
  search?: string;
  /** ACTIVE atau EXPIRED. */
  status?: string;
}
