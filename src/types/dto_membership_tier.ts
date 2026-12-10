// ===== Tingkatan member per owner (GET /membership-tier) =====

export interface MembershipTier {
  id: number;
  /** Tier berlaku untuk semua toko milik owner ini. */
  owner_id: number;
  name: string;
  /** Decimal dari backend dikirim sebagai string. */
  min_points: string;
  /** Diskon member dalam persen (0-100). */
  discount_percent: string;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface MembershipTierListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
  store_id?: number;
  /** Filter owner (khusus SUPER_ADMIN). */
  owner_id?: number;
  /** Hanya tier aktif (dipakai POS). */
  only_active?: boolean;
}

export interface MembershipTierPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface MembershipTierListResponse {
  status: string;
  data: MembershipTier[];
  pagination: MembershipTierPagination;
}

export interface CreateMembershipTierDto {
  /** Legacy: toko asal, diabaikan backend. */
  store_id?: number;
  /** Hanya SUPER_ADMIN yang perlu mengisi owner tujuan. */
  owner_id?: number;
  name: string;
  min_points?: string;
  discount_percent: string;
  is_active?: boolean;
}

export interface UpdateMembershipTierDto {
  name: string;
  min_points?: string;
  discount_percent: string;
  is_active: boolean;
}

export interface UpdateMembershipTierArgs {
  id: number;
  data: UpdateMembershipTierDto;
}

export interface UpdateMembershipTierActiveArgs {
  id: number;
  is_active: boolean;
}

export interface MembershipTierResponse {
  status: string;
  message: string;
  membership_tier?: MembershipTier;
}

export interface DeleteMembershipTierResponse {
  status: string;
  message: string;
}

// ===== Helper =====

const num = (value: string | number | null | undefined) =>
  Number(value ?? 0) || 0;

/** Diskon member untuk subtotal tertentu. */
export function tierDiscountAmount(
  tier: MembershipTier,
  subtotal: number,
): number {
  if (subtotal <= 0) return 0;
  const percent = Math.min(Math.max(num(tier.discount_percent), 0), 100);
  return Math.round((subtotal * percent) / 100);
}

/** Label singkat, mis. "Gold · 10%". */
export function tierLabel(tier: MembershipTier): string {
  return `${tier.name} · ${num(tier.discount_percent)}%`;
}

/** Tier aktif yang dipakai pelanggan: pilihan manual, atau tertinggi sesuai poin. */
export function resolveMemberTier(
  customer:
    | {
        is_member?: boolean | null;
        membership_tier_id?: number | null;
        points?: string | number | null;
      }
    | null
    | undefined,
  tiers: MembershipTier[],
): MembershipTier | null {
  if (!customer?.is_member) return null;

  const active = tiers.filter((t) => t.is_active);
  if (active.length === 0) return null;

  if (customer.membership_tier_id != null) {
    const chosen = active.find((t) => t.id === customer.membership_tier_id);
    if (chosen) return chosen;
  }

  const points = num(customer.points);
  const eligible = active
    .filter((t) => num(t.min_points) <= points)
    .sort((a, b) => num(a.min_points) - num(b.min_points));

  return eligible.length > 0 ? eligible[eligible.length - 1] : null;
}
