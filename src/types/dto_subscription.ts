// Tipe mengikuti response API /api/web/subscribe*

// ===== Plans =====
export interface PlanItem {
  /** Kode paket, juga dipakai sebagai id di UI */
  id: string;
  name: string;
  description: string;
  /** Harga per bulan (Rupiah) */
  monthly: number;
  /** Diskon bila dibayar per tahun (persen) */
  yearly_discount_percent: number;
  popular: boolean;
  max_stores: number | null;
  max_employees: number | null;
  features: string[];
}

export interface PlansResponse {
  status: string;
  message: string;
  data: PlanItem[];
}

// ===== Overview =====
export interface ActiveSubscription {
  plan_id: string;
  plan_name: string;
  billing_cycle: string;
  /** RFC3339 / waktu sertifikasi */
  period_end: string;
  days_left: number;
  period_days: number;
}

export interface InvoiceItem {
  /** ID tagihan langganan (dipakai untuk konfirmasi admin). */
  id: number;
  invoice_number: string;
  /** YYYY-MM-DD */
  date: string;
  plan_name: string;
  billing_cycle: string;
  base_amount: number;
  tax_amount: number;
  total_amount: number;
  /** PAID, PENDING, atau CANCELLED */
  payment_status: string;
}

export interface SubscriptionOverview {
  current: ActiveSubscription | null;
  invoices: InvoiceItem[];
}

export interface OverviewResponse {
  status: string;
  message: string;
  data: SubscriptionOverview | null;
}

// ===== Subscribe =====
export interface SubscribeDto {
  plan_id: string;
  /** "bulanan" | "tahunan" */
  billing_cycle: string;
  payment_method: string;
}

export interface SubscribeResult {
  /** Null bila tagihan baru masih PENDING (belum dikonfirmasi admin). */
  current: ActiveSubscription | null;
  invoice: InvoiceItem;
  overview: SubscriptionOverview;
}

export interface SubscribeResponse {
  status: string;
  message: string;
  data: SubscribeResult | null;
}

// ===== Admin plan management (SUPER_ADMIN) =====
//
// Paket langganan dikelola SUPER_ADMIN: harga bisa diubah dan daftar fitur
// bisa ditambah/dikurangi kapan saja.

export interface AdminPlanItem {
  id: number;
  code: string;
  name: string;
  description: string;
  /** Harga per bulan (Rupiah) */
  monthly: number;
  yearly_discount_percent: number;
  popular: boolean;
  max_stores: number | null;
  max_employees: number | null;
  features: string[];
  sort_order: number;
  is_active: boolean;
}

export interface CreatePlanDto {
  code: string;
  name: string;
  description?: string | null;
  monthly: number;
  yearly_discount_percent: number;
  features: string[];
  max_stores?: number | null;
  max_employees?: number | null;
  popular: boolean;
  sort_order: number;
  is_active: boolean;
}

/** Kode paket tidak diubah saat update. */
export type UpdatePlanDto = Omit<CreatePlanDto, "code">;

export interface AdminPlansResponse {
  status: string;
  message: string;
  data: AdminPlanItem[];
}

export interface AdminPlanResponse {
  status: string;
  message: string;
  data: AdminPlanItem | null;
}

export interface PlanMessageResponse {
  status: string;
  message: string;
}