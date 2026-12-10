// ===== Tipe aturan diskon per toko (GET /discount) =====

export type DiscountType = "PERCENTAGE" | "FIXED";

/** Cakupan diskon: total belanja, satu produk, atau grup produk. */
export type DiscountScope = "ORDER" | "PRODUCT" | "GROUP";

/** Anggota grup diskon: produk langsung atau kategori (grup produk). */
export interface DiscountGroupItem {
  item_type: "PRODUCT" | "CATEGORY";
  product_id: number | null;
  category_id: number | null;
}

export interface DiscountGroup {
  name: string;
  items: DiscountGroupItem[];
}

export interface Discount {
  id: number;
  store_id: number;
  name: string;
  /** "ORDER" (default), "PRODUCT", atau "GROUP". */
  scope: DiscountScope;
  /** Produk sasaran bila `scope = "PRODUCT"`. */
  product_id: number | null;
  /** "PERCENTAGE" atau "FIXED". */
  discount_type: string;
  /** Decimal dari backend dikirim sebagai string. */
  value: string;
  min_purchase: string;
  max_discount: string | null;
  /** RFC3339 atau null. */
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
  /** Grup produk (terisi untuk `scope = "GROUP"`). */
  groups: DiscountGroup[];
}

export interface DiscountListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string;
  order_direction?: "asc" | "desc";
  store_id?: number;
  /** Filter cakupan diskon. */
  scope?: DiscountScope;
  /** Hanya diskon aktif (dipakai POS). */
  only_active?: boolean;
  /** Hanya diskon dengan minimal belanja <= nilai ini (dipakai POS). */
  max_min_purchase?: string;
}

export interface DiscountPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface DiscountListResponse {
  status: string;
  data: Discount[];
  pagination: DiscountPagination;
}

export interface CreateDiscountDto {
  store_id: number;
  name: string;
  scope?: DiscountScope;
  product_id?: number | null;
  groups?: DiscountGroup[];
  discount_type: DiscountType;
  value: string;
  min_purchase?: string;
  max_discount?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  is_active?: boolean;
}

export interface UpdateDiscountDto {
  name: string;
  scope?: DiscountScope;
  product_id?: number | null;
  /** Bila diisi, seluruh grup diganti; bila tidak, grup lama dipertahankan. */
  groups?: DiscountGroup[];
  discount_type: DiscountType;
  value: string;
  min_purchase?: string;
  max_discount?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
}

export interface UpdateDiscountArgs {
  id: number;
  data: UpdateDiscountDto;
}

export interface UpdateDiscountActiveArgs {
  id: number;
  is_active: boolean;
}

export interface DiscountResponse {
  status: string;
  message: string;
  discount?: Discount;
}

export interface DeleteDiscountResponse {
  status: string;
  message: string;
}

// ===== Helper aturan diskon =====

const money = (value: string | number | null | undefined) => Number(value ?? 0) || 0;

/** Potongan untuk nilai dasar tertentu, dibatasi dasar itu sendiri. */
export function discountAmount(rule: Discount, base: number): number {
  if (base <= 0) return 0;

  let amount: number;
  if (rule.discount_type.toUpperCase() === "PERCENTAGE") {
    amount = (base * money(rule.value)) / 100;
    const cap = money(rule.max_discount);
    if (cap > 0 && amount > cap) amount = cap;
  } else {
    amount = money(rule.value);
  }

  amount = Math.round(amount);
  return Math.max(0, Math.min(amount, Math.round(base)));
}

// ===== Cakupan & resolusi sasaran =====

/** Normalisasi scope dari backend (default "ORDER" untuk data lama). */
export function normalizeScope(scope: string | null | undefined): DiscountScope {
  const value = (scope ?? "").toUpperCase();
  if (value === "PRODUCT" || value === "GROUP") return value;
  return "ORDER";
}

export const SCOPE_LABEL: Record<DiscountScope, string> = {
  ORDER: "Total belanja",
  PRODUCT: "Per produk",
  GROUP: "Grup produk",
};

/** Produk yang cukup untuk menentukan apakah sebuah diskon berlaku. */
export interface DiscountTargetProduct {
  /** ID master product (dipakai aturan `PRODUCT`/`GROUP`). */
  masterId: number;
  categoryId: number;
}

/** Baris keranjang yang dipakai menghitung potongan per produk. */
export interface DiscountItem {
  /** ID store-product (untuk mencocokkan ke baris UI). */
  lineId: number;
  /** ID master product (dicocokkan dengan aturan diskon). */
  masterId: number;
  categoryId: number;
  /** Total harga baris sebelum diskon (harga × qty). */
  lineAmount: number;
}

/**
 * Himpunan ID produk (master) yang terkena diskon `PRODUCT`/`GROUP`.
 *
 * Untuk `GROUP`, kategori anggota dianggap sebagai grup: semua produk pada
 * kategori itu — termasuk subkategori turunannya — ikut disertakan.
 */
export function discountTargetIds(
  rule: Discount,
  items: DiscountTargetProduct[],
): Set<number> {
  const targets = new Set<number>();
  const scope = normalizeScope(rule.scope);

  if (scope === "PRODUCT") {
    if (rule.product_id != null) targets.add(rule.product_id);
    return targets;
  }

  if (scope !== "GROUP") return targets;

  const categoryIds = new Set<number>();
  for (const group of rule.groups ?? []) {
    for (const item of group.items) {
      if (item.item_type === "PRODUCT" && item.product_id != null) {
        targets.add(item.product_id);
      }
      if (item.item_type === "CATEGORY" && item.category_id != null) {
        categoryIds.add(item.category_id);
      }
    }
  }

  // Produk yang kategorinya langsung ditunjuk grup.
  for (const product of items) {
    if (categoryIds.has(product.categoryId)) targets.add(product.masterId);
  }

  return targets;
}

/** `true` bila diskon PRODUCT/GROUP mengenai minimal satu baris keranjang. */
export function discountAppliesToItems(rule: Discount, items: DiscountItem[]): boolean {
  if (items.length === 0) return false;
  const scope = normalizeScope(rule.scope);
  if (scope === "ORDER") return true;

  const products: DiscountTargetProduct[] = items.map((i) => ({
    masterId: i.masterId,
    categoryId: i.categoryId,
  }));
  const targets = discountTargetIds(rule, products);
  return items.some((i) => targets.has(i.masterId));
}

/**
 * Potongan per baris untuk diskon PRODUCT/GROUP.
 * Mengembalikan Map id baris (store-product) -> nominal (hanya yang > 0).
 */
export function perItemDiscounts(rule: Discount, items: DiscountItem[]): Map<number, number> {
  const result = new Map<number, number>();
  const scope = normalizeScope(rule.scope);
  if (scope === "ORDER") return result;

  const products: DiscountTargetProduct[] = items.map((i) => ({
    masterId: i.masterId,
    categoryId: i.categoryId,
  }));
  const targets = discountTargetIds(rule, products);

  for (const item of items) {
    if (!targets.has(item.masterId)) continue;
    const amount = discountAmount(rule, item.lineAmount);
    if (amount > 0) {
      result.set(item.lineId, (result.get(item.lineId) ?? 0) + amount);
    }
  }

  return result;
}

/**
 * Total potongan sebuah diskon untuk subtotal keranjang.
 * - ORDER: potongan atas subtotal.
 * - PRODUCT/GROUP: jumlah potongan semua baris yang terkena.
 */
export function ruleDiscountTotal(
  rule: Discount,
  subtotal: number,
  items: DiscountItem[] = [],
): number {
  if (normalizeScope(rule.scope) === "ORDER") {
    return discountAmount(rule, subtotal);
  }

  let total = 0;
  for (const amount of perItemDiscounts(rule, items).values()) total += amount;
  return Math.min(Math.round(total), Math.round(subtotal));
}

/** Diskon berlaku bila aktif, dalam periode, dan minimal belanja terpenuhi. */
export function isDiscountAvailable(
  rule: Discount,
  subtotal: number,
  now: Date = new Date(),
  items: DiscountItem[] = [],
): boolean {
  if (!rule.is_active) return false;
  if (subtotal <= 0 || subtotal < money(rule.min_purchase)) return false;

  const start = rule.start_date ? new Date(rule.start_date) : null;
  const end = rule.end_date ? new Date(rule.end_date) : null;
  if (start && now < start) return false;
  if (end && now > end) return false;

  // Diskon per produk/grup hanya muncul bila keranjang memuat produk terkait.
  if (items.length > 0 && !discountAppliesToItems(rule, items)) return false;

  return true;
}

/** Label singkat nilai diskon, mis. "10%" atau "Rp 5.000". */
export function discountValueLabel(rule: Discount): string {
  if (rule.discount_type.toUpperCase() === "PERCENTAGE") {
    const cap = money(rule.max_discount);
    return cap > 0
      ? `${money(rule.value)}% (maks. Rp ${cap.toLocaleString("id-ID")})`
      : `${money(rule.value)}%`;
  }
  return `Rp ${money(rule.value).toLocaleString("id-ID")}`;
}
