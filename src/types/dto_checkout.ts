// Label UI lama -> payment_method_id di backend.
// POS sekarang mengirim `code` langsung dari /payment-method, peta ini hanya
// fallback bila masih ada label lama ("Tunai", "Kartu", ...).
export const PAYMENT_METHOD_ID: Record<string, string> = {
  Tunai: "CASH",
  QRIS: "QRIS",
  Kartu: "CARD",
  Transfer: "TRANSFER",
};

// Kode yang valid di backend (case-insensitive).
const PAYMENT_METHOD_CODE = /^[A-Z][A-Z0-9_]*$/;

// Terima kode backend ("CASH", "EWALLET", "qris") atau label lama ("Tunai", "Kartu").
export function toPaymentMethodId(labelOrCode: string): string {
  const raw = labelOrCode.trim();
  if (!raw) return "CASH";
  const mapped = PAYMENT_METHOD_ID[raw];
  if (mapped) return mapped;
  const upper = raw.toUpperCase();
  // Nilai sudah berupa kode (bukan kalimat) -> kirim apa adanya.
  return PAYMENT_METHOD_CODE.test(upper) ? upper : raw;
}

// Body checkout di backend. Field Decimal dikirim sebagai string.
export interface CheckoutDto {
  cart_id: number;
  store_id: number;
  user_id: number;
  discount: string;
  paid_amount: string;
  shipping_cost: string;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  payment_method_id: string;
  tax_amount: string;
  service_charge: string;
  /** Aturan diskon toko yang dipakai (opsional). */
  discount_id?: number | null;
  /** Pelanggan terhubung; bila member, backend menghitung diskon tier. */
  customer_id?: number | null;
  /** Jumlah point yang ingin ditukar (0 = tidak memakai point). */
  points_to_redeem?: number;
  /** Minta backend memakai seluruh point yang memenuhi syarat. */
  use_all_points?: boolean;
  /** Checkout sebagai hutang/kasbon; `paid_amount` menjadi DP. */
  create_debt?: boolean;
  debt_due_date?: string | null;
  debt_installment_count?: number | null;
  debt_installment_amount?: string | null;
  debt_note?: string | null;
}

// rust_decimal terserialisasi sebagai string.
export type Money = string | null;

export interface CheckoutOrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  price: Money;
  qty: number;
  subtotal: Money;
  /** Nominal diskon produk/grup untuk baris ini (informasi). */
  discount_amount?: Money;
  discount_id?: number | null;
  discount_name?: string | null;
}

export interface CheckoutOrder {
  id: number;
  order_number: string;
  status: string;
  subtotal: Money;
  shipping_cost: Money;
  discount: Money;
  /** Aturan diskon yang dipakai (total belanja / per produk / grup). */
  discount_id?: number | null;
  discount_name?: string | null;
  customer_id?: number | null;
  member_discount?: Money;
  membership_tier_name?: string | null;
  points_earned?: Money;
  /** Point yang ditukar pada transaksi ini. */
  points_redeemed?: Money;
  /** Nilai rupiah point yang ditukar. */
  redeem_discount?: Money;
  /** Saldo point member setelah transaksi. */
  points_balance?: Money;
  tax_amount?: Money;
  service_charge?: Money;
  total: Money;
  payment_status: string;
  payment_method_id?: string;
  [key: string]: unknown;
}

export interface CheckoutPayment {
  id: number;
  amount: Money;
  paid_amount: Money;
  change_amount: Money;
  status: string;
  [key: string]: unknown;
}

/** Hutang yang dibuat otomatis saat checkout memakai mode kasbon. */
export interface CheckoutDebt {
  id: number;
  customer_id: number;
  customer_name: string;
  order_id: number | null;
  debt_number: string;
  principal_amount: Money;
  paid_amount: Money;
  remaining_amount: Money;
  status: string;
  due_date: string | null;
  [key: string]: unknown;
}

export interface CheckoutDetail {
  order: CheckoutOrder;
  items: CheckoutOrderItem[];
  payment: CheckoutPayment | null;
  debt?: CheckoutDebt | null;
}

// Response bisa langsung CheckoutDetail atau dibungkus { data }.
export type CheckoutResponse = CheckoutDetail;
export type CheckoutRawResponse = CheckoutDetail | { data: CheckoutDetail };

// Input dari UI (angka biasa), diubah ke CheckoutDto oleh buildCheckoutDto.
export interface CheckoutInput {
  cartId: number;
  storeId: number;
  userId: number;
  customerId?: number | null;
  customerName?: string;
  payMethodLabel: string; // "Tunai" | "QRIS" | "Kartu" | "Transfer"
  total: number;
  paidAmount: number; // uang yang dibayar (tunai)
  shippingCost?: number;
  discount?: number;
  /** ID aturan diskon toko; bila diisi backend menghitung potongannya. */
  discountId?: number | null;
  /** Pajak (PPN) dari pengaturan toko. */
  taxAmount?: number;
  /** Biaya layanan dari pengaturan toko. */
  serviceCharge?: number;
  /** Point yang ditukar member (0 = tidak memakai point). */
  pointsToRedeem?: number;
  /** Pakai semua point yang memenuhi syarat minimum & saldo. */
  useAllPoints?: boolean;
  /** Checkout sebagai hutang/kasbon. Wajib memilih pelanggan. */
  createDebt?: boolean;
  /** DP yang dibayar sekarang; sisanya menjadi hutang. */
  debtDownPayment?: number;
  debtDueDate?: string | null;
  debtInstallmentCount?: number | null;
  debtInstallmentAmount?: number | null;
  debtNote?: string | null;
}

// Nama default bila kasir tidak memilih customer (backend mewajibkan minimal 1 karakter).
export const DEFAULT_CUSTOMER_NAME = "Umum";

export function buildCheckoutDto(input: CheckoutInput): CheckoutDto {
  const isDebt = Boolean(input.createDebt);
  const paymentMethodId = isDebt ? "DEBT" : toPaymentMethodId(input.payMethodLabel);
  const isCash = !isDebt && paymentMethodId === "CASH";
  // Backend menolak nama kosong ("Shipping name is required").
  const shippingName = input.customerName?.trim() || DEFAULT_CUSTOMER_NAME;

  const pointsToRedeem = Math.max(0, Math.trunc(input.pointsToRedeem ?? 0));
  // DP tidak boleh negatif atau melebihi total tagihan.
  const debtDownPayment = isDebt
    ? Math.min(
        Math.max(0, input.debtDownPayment ?? input.paidAmount ?? 0),
        input.total,
      )
    : 0;

  return {
    cart_id: input.cartId,
    store_id: input.storeId,
    user_id: input.userId,
    discount: String(input.discount ?? 0),
    discount_id: input.discountId ?? null,
    customer_id: input.customerId ?? null,
    ...(pointsToRedeem > 0 ? { points_to_redeem: pointsToRedeem } : {}),
    ...(input.useAllPoints ? { use_all_points: true } : {}),
    shipping_cost: String(input.shippingCost ?? 0),
    tax_amount: String(input.taxAmount ?? 0),
    service_charge: String(input.serviceCharge ?? 0),
    // Tunai: input kasir. Mode hutang: DP. Non-tunai: dianggap lunas.
    paid_amount: String(
      isDebt ? debtDownPayment : isCash ? input.paidAmount : input.total,
    ),
    shipping_name: shippingName,
    shipping_phone: "",
    shipping_address: "",
    payment_method_id: paymentMethodId,
    ...(isDebt
      ? {
          create_debt: true,
          debt_due_date: input.debtDueDate || null,
          debt_installment_count: input.debtInstallmentCount ?? null,
          debt_installment_amount:
            input.debtInstallmentAmount != null
              ? String(input.debtInstallmentAmount)
              : null,
          debt_note: input.debtNote?.trim() || null,
        }
      : {}),
  };
}

// Ambil pesan error dari FetchBaseQueryError / SerializedError.
export function getCheckoutErrorMessage(error: unknown): string | null {
  if (!error) return null;

  if (typeof error === "object" && "data" in error) {
    const data = (error as { data: unknown }).data;
    if (typeof data === "string" && data) return data;
    if (data && typeof data === "object") {
      const d = data as { message?: unknown; error?: unknown };
      // Backend bisa mengembalikan "Validasi gagal: ValidationErrors(...)" atau
      // detail field. Ambil pesan yang paling mudah dibaca bila ada.
      const detail = firstValidationMessage(d.message ?? d.error);
      if (detail) return detail;
      if (typeof d.message === "string" && d.message) return d.message;
      if (typeof d.error === "string" && d.error) return d.error;
      return "Checkout gagal. Periksa data lalu coba lagi.";
    }
  }

  if (typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }

  return "Checkout gagal";
}

// Ambil pesan "Shipping name is required" dari error validasi backend.
function firstValidationMessage(value: unknown): string | null {
  const text = typeof value === "string" ? value : "";
  const match = text.match(/message:\s*Some\("([^"]+)"\)/);
  return match ? match[1] : null;
}