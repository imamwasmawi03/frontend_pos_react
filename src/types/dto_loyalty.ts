// ===== Entity =====
// Member dimiliki OWNER (lintas toko milik owner yang sama). Nomor keanggotaan
// unik per owner dan dapat dipakai di semua tokonya.
export interface Member {
  id: number;
  owner_id: number | null;
  store_id: number;
  store_name: string;
  customer_code: string;
  membership_number: string | null;
  name: string;
  phone: string;
  email: string;
  address: string;
  gender: string;
  is_active: boolean;
  is_member: boolean;
  membership_tier_id: number | null;
  membership_tier_name: string | null;
  /** Saldo point aktif (string desimal dari backend). */
  points: string;
  member_since: string | null;
  member_notes: string | null;
  created_at: string | null;
  updated_at: string | null;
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

export interface MemberListParams {
  page?: number;
  page_size?: number;
  search?: string;
  /** Backend memakai string "true"/"false" agar cocok dengan kolom teks. */
  is_active?: "true" | "false";
  order_by?: string;
  order_direction?: OrderDirection;
  owner_id?: number;
}

export interface PointHistoryParams {
  page?: number;
  page_size?: number;
  customer_id?: number;
  store_id?: number;
  transaction_type?: PointTransactionType;
  start_date?: string;
  end_date?: string;
  order_by?: string;
  order_direction?: OrderDirection;
}

// ===== Request Body =====
// Data induk pelanggan/member dibuat lewat halaman Pelanggan (customerApi).
// Hanya penyesuaian point yang dikirim dari halaman Point.
export interface AdjustPointDto {
  /** Positif menambah saldo; negatif mengurangi. */
  points: number;
  reason: string;
  store_id?: number | null;
}

// ===== Response =====
export interface MemberListResponse {
  status: string;
  data: Member[];
  pagination: Pagination;
}

export interface MemberResponse {
  status: string;
  message: string;
  data: Member | null;
}

export interface MutationResponse {
  status: string;
  message: string;
}

export interface MemberSummary {
  total_members: number;
  active_members: number;
  total_points: string;
}

export interface MemberSummaryResponse {
  status: string;
  data: MemberSummary;
}

// ===== Point Ledger =====
export type PointTransactionType = "EARN" | "REDEEM" | "ADJUSTMENT" | "REVERSAL";

export interface PointHistoryItem {
  id: number;
  customer_id: number;
  store_id: number | null;
  store_name: string | null;
  transaction_type: PointTransactionType;
  /** Unit point pada baris ini; `direction` menentukan tanda. */
  points: string;
  /** +1 = saldo bertambah, -1 = saldo berkurang. */
  direction: number;
  reference_type: string | null;
  reference_id: number | null;
  order_id: number | null;
  order_number: string | null;
  description: string | null;
  created_by: number | null;
  created_by_name: string | null;
  balance_after: string;
  expires_at: string | null;
  created_at: string;
}

export interface PointHistoryResponse {
  status: string;
  data: PointHistoryItem[];
  pagination: Pagination;
}

// ===== POS Checkout Info =====
export interface MemberCheckoutInfo {
  customer_id: number;
  name: string;
  membership_number: string | null;
  is_member: boolean;
  is_active: boolean;
  loyalty_enabled: boolean;
  points: string;
  min_redeem: string;
  redeem_value: string;
  earn_rate: string;
  estimated_earn: string;
  max_redeemable: string;
  max_discount: string;
  /** Alasan redeem belum tersedia (mis. saldo < minimum). */
  redeem_blocked_reason: string | null;
}

export interface MemberCheckoutInfoResponse {
  status: string;
  data: MemberCheckoutInfo;
}

// ===== Owner Loyalty Settings =====
export interface LoyaltySettings {
  id: number;
  owner_id: number;
  loyalty_enabled: boolean;
  /** 1 point untuk setiap `earn_rate` rupiah. */
  earn_rate: string;
  /** Nilai rupiah 1 point saat redeem. */
  redeem_value: string;
  /** Minimum point per transaksi redeem. */
  min_redeem: string;
  /** Masa berlaku point (hari). null = tanpa kedaluwarsa. */
  expiry_days: number | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateLoyaltySettingsDto {
  loyalty_enabled: boolean;
  earn_rate: number;
  redeem_value: number;
  min_redeem: number;
  expiry_days: number | null;
}

export interface LoyaltySettingsResponse {
  status: string;
  message: string;
  data: LoyaltySettings;
}

// ===== Audit =====
export interface LoyaltyAuditLog {
  id: number;
  module: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  store_id: number | null;
  user_id: number;
  user_name: string | null;
  description: string | null;
  metadata: unknown;
  created_at: string;
}

export interface LoyaltyAuditResponse {
  status: string;
  data: LoyaltyAuditLog[];
  pagination: Pagination;
}

// ===== Helpers =====
export const MAX_EARN_RATE = 10_000_000;
export const MAX_REDEEM_VALUE = 1_000_000;
export const MAX_EXPIRY_DAYS = 3650;

export const POINT_TYPE_LABELS: Record<PointTransactionType, string> = {
  EARN: "Poin Didapat",
  REDEEM: "Poin Ditukar",
  ADJUSTMENT: "Penyesuaian",
  REVERSAL: "Pembatalan",
};

/** Format angka point (dibulatkan ke bilangan bulat). */
export function formatPoints(value: string | number | null | undefined): string {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  if (!Number.isFinite(parsed)) return "0";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(parsed);
}

/** Nilai bertanda untuk baris ledger (mis. "+21" / "-20"). */
export function signedPoints(row: PointHistoryItem): string {
  const value = Number(row.points ?? 0);
  const signed = row.direction >= 0 ? value : -value;
  return `${signed > 0 ? "+" : ""}${formatPoints(signed)}`;
}
