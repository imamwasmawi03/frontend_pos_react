import { useEffect, useState, type ReactNode } from "react";
import {
  X,
  Plus,
  Minus,
  Search,
  Trash2,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  User,
  Banknote,
  QrCode,
  CreditCard,
  Landmark,
  Wallet,
  CheckCircle2,
  MapPin,
  Package,
  PackageSearch,
  ShoppingCart,
  ClipboardList,
  Tag,
  AlertCircle,
  Printer,
  Crown,
  HandCoins,
  CalendarDays,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";
import Header from "../layout/header";
import { usePos, formatRupiah } from "../../hooks/pos_hook";
import { useCheckout } from "../../hooks/checkout_hook";
import { useSession } from "../../context/SessionContext";
import { useGetCustomersQuery } from "../../features/customer/customerApi";
import { useGetPaymentMethodsQuery } from "../../features/payment_method/paymentMethodApi";
import { isPaymentMethodActive } from "../../types/dto_payment_method";
import { useGetStoreSettingQuery } from "../../features/store_setting/storeSettingApi";
import { useLazyGetStoreQrisQrQuery } from "../../features/store_qris/storeQrisApi";
import { useGetDiscountsQuery } from "../../features/discount/discountApi";
import { useGetMembershipTiersQuery } from "../../features/membership/membershipTierApi";
import { useGetMemberCheckoutInfoQuery, useGetMembersQuery } from "../../features/loyalty/loyaltyApi";
import { formatPoints, type Member } from "../../types/dto_loyalty";
import {
  useGetActiveCashSessionQuery,
  useOpenCashSessionMutation,
} from "../../features/cash/cashApi";
import {
  discountValueLabel,
  isDiscountAvailable,
  perItemDiscounts,
  ruleDiscountTotal,
  SCOPE_LABEL,
  type DiscountItem,
} from "../../types/dto_discount";
import {
  resolveMemberTier,
  tierDiscountAmount,
  tierLabel,
} from "../../types/dto_membership_tier";
import { printReceipt, type ReceiptOrder } from "../../utils/print_receipt";
import { useStoreReceipt } from "../../hooks/store_receipt_hook";
import BarcodeScanner from "../../components/pos/BarcodeScanner";
import WhatsAppReceiptDialog from "../../components/pos/WhatsAppReceiptDialog";
import { resolveImageUrl } from "../../utils/imageUrl";

// Ikon per kode metode pembayaran (fallback: Wallet).
const PAY_METHOD_ICON: Record<string, LucideIcon> = {
  CASH: Banknote,
  QRIS: QrCode,
  CARD: CreditCard,
  CREDIT: CreditCard,
  DEBIT: CreditCard,
  TRANSFER: Landmark,
  EWALLET: Wallet,
  E_WALLET: Wallet,
  WALLET: Wallet,
};

interface PayMethodOption {
  code: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Pencarian member (pelanggan yang ditandai member) di toko aktif. Pencarian
 * tetap memakai endpoint loyalty agar nomor keanggotaan ikut dicocokkan,
 * tetapi hasil dibatasi ke pelanggan pada toko yang sedang dipakai kasir.
 * Data induk pelanggan dikelola di halaman Pelanggan.
 */
function MemberLookup({
  storeId,
  disabled,
  onPick,
}: {
  storeId: number | null;
  disabled: boolean;
  onPick: (member: Member) => void;
}) {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const { data, isFetching } = useGetMembersQuery(
    {
      search: term,
      is_active: "true",
      page: 1,
      page_size: 10,
      order_by: "name",
      order_direction: "asc",
    },
    { skip: term.length === 0 || storeId === null },
  );
  const results = (data?.data ?? []).filter((m) => m.store_id === storeId);

  return (
    <div className="mt-2">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTerm(query.trim());
        }}
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nomor keanggotaan / nama / telepon"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={disabled || !query.trim()}
          className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          Cari
        </button>
      </form>

      {isFetching && <p className="mt-2 text-xs text-gray-400">Mencari member...</p>}
      {!isFetching && term && results.length === 0 && (
        <p className="mt-2 text-xs text-gray-500">Member tidak ditemukan.</p>
      )}
      {results.length > 0 && (
        <ul className="mt-2 divide-y divide-gray-200 rounded-lg bg-white">
          {results.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(m)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:bg-blue-50"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-gray-800">{m.name}</span>
                  <span className="block truncate text-gray-400">
                    {m.membership_number ?? "-"} · {m.store_name || "Toko"}
                    {m.phone ? ` · ${m.phone}` : ""}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-amber-600">
                  {formatPoints(m.points)} poin
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  tone = "default",
  compact = false,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  tone?: "default" | "error";
  compact?: boolean;
  action?: ReactNode;
}) {
  const isError = tone === "error";
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "py-6" : "py-12"
      }`}
    >
      <div
        className={`flex items-center justify-center rounded-full ${
          compact ? "h-14 w-14" : "h-20 w-20"
        } ${isError ? "bg-red-50 text-red-400" : "bg-blue-50 text-blue-300"}`}
      >
        <Icon className={compact ? "h-7 w-7" : "h-10 w-10"} strokeWidth={1.5} />
      </div>
      <p className="mt-3 text-sm font-semibold text-gray-700">{title}</p>
      {description && (
        <p className="mt-1 max-w-[16rem] text-xs text-gray-400">{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export default function Pos() {
  const {
    storeId,
    products,
    categories,
    getCategoryName,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    carts,
    selectedCartId,
    cartLines,
    cartSubtotal,
    cartTotalQty,
    qtyByProduct,
    isLoading,
    isCategoriesLoading,
    isFetching,
    isError,
    refetch,
    isCartsLoading,
    isCartsError,
    refetchCarts,
    isCartDetailLoading,
    isCartBusy,
    query,
    categoryId,
    handleSearch,
    handleCategoryChange,
    goToPage,
    selectCart,
    newCart,
    addToCart,
    scanBarcode,
    changeQty,
    removeLine,
    clearCart,
    afterCheckout,
  } = usePos();

  // State UI lokal (modal, tab, pembayaran)
  const [showPay, setShowPay] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [orderType] = useState("di Tempat");
  const [payMethod, setPayMethod] = useState("CASH");
  const [paid, setPaid] = useState(""); // angka mentah, mis. "100000"
  const [discountId, setDiscountId] = useState<number | null>(null);
  // Mode hutang/kasbon: DP opsional, sisa tagihan menjadi hutang pelanggan.
  const [isDebtMode, setIsDebtMode] = useState(false);
  const [debtDueDate, setDebtDueDate] = useState("");
  const [debtNote, setDebtNote] = useState("");

  // Metode pembayaran dari backend (hanya yang aktif di toko ini).
  const { data: payMethodData, isLoading: isPayMethodsLoading } = useGetPaymentMethodsQuery(
    {
      store_id: storeId ?? 0,
      only_active: true,
      page_size: 100,
      order_by: "id",
    },
    { skip: storeId === null },
  );

  const payMethods: PayMethodOption[] = (payMethodData?.data ?? [])
    .filter(isPaymentMethodActive)
    .map((m) => ({
      code: m.code,
      label: m.name || m.code,
      icon: PAY_METHOD_ICON[m.code.toUpperCase()] ?? Wallet,
    }));

  // Pastikan pilihan aktif ada di daftar; jika belum, pakai opsi pertama.
  const activePayMethod =
    payMethods.find((m) => m.code === payMethod) ?? payMethods[0];

  // QRIS dinamis untuk modal pembayaran (nominal mengikuti total pesanan).
  const isQrisSelected =
    !isDebtMode && activePayMethod?.code?.toUpperCase() === "QRIS";
  const [
    loadQrisQr,
    {
      data: qrisQrData,
      isFetching: isQrisQrLoading,
      isError: isQrisQrError,
    },
  ] = useLazyGetStoreQrisQrQuery();

  // Sesi kas aktif milik kasir yang login. Pembayaran tunai wajib memiliki
  // sesi kas terbuka agar uang yang masuk ke laci tercatat di laporan kas.
  const {
    data: activeCashSessionData,
    refetch: refetchActiveCashSession,
  } = useGetActiveCashSessionQuery(
    { store_id: storeId ?? 0 },
    { skip: storeId === null },
  );
  const activeCashSession = activeCashSessionData?.data ?? null;
  const isCashSessionOpen = activeCashSession?.status === "OPEN";
  const [openCashSession, { isLoading: isOpeningCashSession }] =
    useOpenCashSessionMutation();
  const [cashOpeningAmount, setCashOpeningAmount] = useState("");
  const [cashOpenError, setCashOpenError] = useState("");

  const handleOpenCashSession = async () => {
    if (storeId === null) return;
    setCashOpenError("");
    const amount = Number(cashOpeningAmount);
    if (!Number.isFinite(amount) || amount < 0) {
      setCashOpenError("Saldo awal kas tidak boleh negatif.");
      return;
    }
    try {
      await openCashSession({
        store_id: storeId,
        opening_cash: String(amount),
      }).unwrap();
      setCashOpeningAmount("");
      await refetchActiveCashSession();
    } catch (err) {
      setCashOpenError(
        (err as { data?: { message?: string } })?.data?.message ??
          "Gagal membuka sesi kas.",
      );
    }
  };

  // Pengaturan pajak & struk toko aktif (dipakai untuk menghitung total).
  const { data: settingData } = useGetStoreSettingQuery(storeId ?? 0, {
    skip: storeId === null,
  });
  const storeSetting = settingData?.data ?? null;
  const serviceRate = storeSetting?.service_enabled ? storeSetting.service_rate : 0;
  const taxRate = storeSetting?.tax_enabled ? storeSetting.tax_rate : 0;

  // Aturan diskon aktif untuk toko ini (dihitung ulang di backend juga).
  const { data: discountData } = useGetDiscountsQuery(
    {
      store_id: storeId ?? undefined,
      only_active: true,
      page_size: 100,
      order_by: "id",
    },
    { skip: storeId === null },
  );
  const discountRules = discountData?.data ?? [];

  // Nama toko asli (bukan "Toko #id") sesuai toko aktif di header.
  const { storeName, resolveStore, paperWidth } = useStoreReceipt();
  const storeLabel = storeId === null ? "Semua Toko" : storeName;
  const itemCount = cartLines.length;
  const serviceAmount = Math.round((cartSubtotal * serviceRate) / 100);
  const taxAmount = Math.round(((cartSubtotal + serviceAmount) * taxRate) / 100);

  // Baris keranjang dalam bentuk yang dipakai aturan diskon per produk/grup.
  const discountItems: DiscountItem[] = cartLines.map((l) => ({
    lineId: l.storeProductId,
    masterId: l.productId,
    categoryId: l.categoryId,
    lineAmount: l.price * l.qty,
  }));

  // Diskon hanya bisa dipilih bila minimal belanja & periode terpenuhi, dan
  // (untuk diskon per produk/grup) keranjang memuat produk yang terkena.
  const availableDiscounts = discountRules.filter((rule) =>
    isDiscountAvailable(rule, cartSubtotal, new Date(), discountItems),
  );
  const selectedDiscount =
    discountRules.find((rule) => rule.id === discountId) ?? null;
  const appliedDiscount =
    selectedDiscount &&
    isDiscountAvailable(selectedDiscount, cartSubtotal, new Date(), discountItems)
      ? selectedDiscount
      : null;
  const discountValue = appliedDiscount
    ? ruleDiscountTotal(appliedDiscount, cartSubtotal, discountItems)
    : 0;
  // Potongan per baris (diskon PRODUCT/GROUP) untuk ditampilkan di keranjang.
  const lineDiscounts = appliedDiscount
    ? perItemDiscounts(appliedDiscount, discountItems)
    : new Map<number, number>();

  // Pelanggan terpilih + tier member. Backend tetap menghitung ulang diskon
  // member saat checkout agar tidak bisa dimanipulasi.
  const [customer, setCustomer] = useState("");
  const [customerId, setCustomerId] = useState("");
  // Pencarian member lintas toko (nomor keanggotaan / nama / telepon).
  const [pointsToRedeem, setPointsToRedeem] = useState("");
  const [useAllPoints, setUseAllPoints] = useState(false);

  const { data: customerData, isLoading: isCustomersLoading } = useGetCustomersQuery({
    page: 1,
    page_size: 100,
    order_by: "name",
    order_direction: "asc",
    ...(storeId !== null ? { store_id: storeId } : {}),
  });

  // Hanya customer aktif yang bisa dipilih (is_active bertipe string di API).
  const customerOptions = (customerData?.data ?? []).filter(
    (c) => String(c.is_active).toLowerCase() === "true",
  );

  const selectedCustomer =
    customerOptions.find((c) => String(c.id) === customerId) ?? null;

  const { data: tierData } = useGetMembershipTiersQuery(
    {
      store_id: storeId ?? undefined,
      only_active: true,
      page_size: 100,
      order_by: "min_points",
      order_direction: "asc",
    },
    { skip: storeId === null },
  );
  const memberTiers = tierData?.data ?? [];
  const memberTier = resolveMemberTier(selectedCustomer, memberTiers);
  const memberDiscountValue =
    memberTier && selectedCustomer
      ? Math.min(
          tierDiscountAmount(memberTier, cartSubtotal),
          Math.max(0, cartSubtotal - discountValue),
        )
      : 0;

  // ===== Loyalty point =====
  // Endpoint member dimiliki OWNER sehingga member dari toko mana pun milik
  // owner yang sama bisa dipakai di sini.
  const { data: memberCheckoutData, isFetching: isMemberInfoLoading } =
    useGetMemberCheckoutInfoQuery(
      {
        id: Number(customerId),
        store_id: storeId ?? 0,
        amount_hint: Math.round(cartSubtotal),
      },
      { skip: storeId === null || !customerId || !selectedCustomer?.is_member },
    );
  // Data member hanya dipakai bila customer terpilih memang member; ini
  // mencegah data lama (customer member sebelumnya) tetap tampil saat kasir
  // mengganti ke customer non-member.
  const checkoutInfo =
    selectedCustomer?.is_member && memberCheckoutData?.data
      ? memberCheckoutData.data
      : null;
  const redeemValue = Number(checkoutInfo?.redeem_value ?? 0);
  const minRedeem = Number(checkoutInfo?.min_redeem ?? 0);
  const requestablePoints = Math.max(
    0,
    Math.floor(
      Number(checkoutInfo?.points ?? 0),
    ),
  );
  const redeemBlocked = Boolean(checkoutInfo?.redeem_blocked_reason);
  const requestedPoints = useAllPoints
    ? requestablePoints
    : Math.max(0, Math.trunc(Number(pointsToRedeem) || 0));
  // Backend membatasi potongan maksimal sebesar subtotal sebelum redeem.
  const affordablePoints = redeemValue > 0 ? Math.floor(cartSubtotal / redeemValue) : 0;
  const appliedPoints = Math.min(requestedPoints, requestablePoints, affordablePoints);
  const redeemDiscountValue = Math.round(appliedPoints * redeemValue);
  const estimatedEarn = Number(checkoutInfo?.estimated_earn ?? 0);

  const total =
    cartSubtotal +
    serviceAmount +
    taxAmount -
    discountValue -
    memberDiscountValue -
    redeemDiscountValue;
  const isCashActive = !isDebtMode && activePayMethod?.code === "CASH";
  const paidInput = Number(paid) || 0;
  // Mode hutang: input "dibayar" adalah DP; non-tunai lain dianggap lunas.
  const paidNumber = isCashActive || isDebtMode ? paidInput : total;
  const debtDownPayment = isDebtMode
    ? Math.min(Math.max(0, paidInput), total)
    : 0;
  const debtRemaining = Math.max(0, total - debtDownPayment);
  const change = isCashActive ? Math.max(0, paidNumber - total) : 0;
  const quickAmounts = [total, 100000, 200000];
  // DP tunai pada mode hutang ikut dicatat ke sesi kas backend.
  const debtNeedsCashSession = isDebtMode && debtDownPayment > 0;
  const needsCashSession =
    (isCashActive || debtNeedsCashSession) && !isCashSessionOpen;

  // Muat QR dinamis saat modal pembayaran terbuka dengan metode QRIS.
  const qrisAmount = Math.max(0, Math.round(total));
  useEffect(() => {
    if (!showPay || !isQrisSelected || storeId === null || qrisAmount <= 0) {
      return;
    }
    loadQrisQr({ store_id: storeId, amount: qrisAmount });
  }, [showPay, isQrisSelected, storeId, qrisAmount, loadQrisQr]);

  const orderPanel = (
    <>
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between px-5 pb-3 pt-5">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Pesanan Saat Ini</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            <span className="font-medium text-blue-600">
              {selectedCartId !== null ? `#${selectedCartId}` : "Belum ada pesanan"}
            </span>{" "}
             ·  {itemCount} item
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
            <MapPin className="h-3 w-3" />
            {storeLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          disabled={itemCount === 0 || isCartBusy}
          className="flex items-center gap-1.5 rounded-xl bg-gray-100 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
          Hapus
        </button>
      </div>

      {/* Daftar pesanan (cart) */}
      <div className="shrink-0 px-5 pb-3">
        {isCartsError ? (
          <p className="flex items-center gap-1.5 text-xs text-red-500">
            <AlertCircle className="h-4 w-4" />
            Gagal memuat daftar pesanan.{" "}
            <button onClick={() => refetchCarts()} className="underline">
              Coba lagi
            </button>
          </p>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {isCartsLoading && (
              <span className="text-xs text-gray-400">Memuat pesanan...</span>
            )}
            {!isCartsLoading && carts.length === 0 && (
              <span className="flex shrink-0 items-center gap-1.5 text-xs text-gray-400">
                <ClipboardList className="h-4 w-4" />
                Belum ada pesanan
              </span>
            )}
            {carts.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={isCartBusy}
                onClick={() => selectCart(c.id)}
                className={
                  selectedCartId === c.id
                    ? "shrink-0 rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm"
                    : "shrink-0 rounded-full bg-gray-100 px-3.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                }
              >
                #{c.id}
              </button>
            ))}
            <button
              type="button"
              disabled={isCartBusy}
              onClick={newCart}
              className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Baru
            </button>
          </div>
        )}
      </div>



      {/* Items */}
      <ul className="mt-3 min-h-[15rem] flex-1 space-y-2.5 overflow-y-auto px-5 py-1">
        {isCartDetailLoading ? (
          <li className="py-10 text-center text-sm text-gray-400">Memuat pesanan...</li>
        ) : cartLines.length === 0 ? (
          <li>
            <EmptyState
              icon={ShoppingCart}
              title="Pesanan masih kosong"
              description="Pilih menu di daftar produk untuk menambahkannya."
            />
          </li>
        ) : (
          cartLines.map((o) => (
            <li
              key={o.id}
              className="group flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-2.5 transition hover:border-blue-200 hover:shadow-md hover:shadow-blue-50"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-2xl text-blue-600">
                {o.imageUrl ? (
                  <img
                    src={resolveImageUrl(o.imageUrl) ?? ""}
                    alt={o.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Package className="h-6 w-6" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-semibold text-gray-800">{o.name}</p>
                <p className="text-xs text-gray-400">{formatRupiah(o.price)}</p>

                <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gray-100 p-0.5">
                  <button
                    type="button"
                    disabled={isCartBusy}
                    onClick={() => changeQty(o, -1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-gray-600 shadow-sm transition hover:text-blue-600 disabled:opacity-50"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold text-gray-800">{o.qty}</span>
                  <button
                    type="button"
                    disabled={isCartBusy}
                    onClick={() => changeQty(o, 1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-end justify-between gap-4 self-stretch">
                <button
                  type="button"
                  disabled={isCartBusy}
                  onClick={() => removeLine(o)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-gray-300 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="text-right">
                  {(() => {
                    const lineDiscount = lineDiscounts.get(o.storeProductId) ?? 0;
                    return lineDiscount > 0 ? (
                      <>
                        <p className="text-xs text-gray-400 line-through">
                          {formatRupiah(o.price * o.qty)}
                        </p>
                        <p className="text-sm font-bold text-gray-900">
                          {formatRupiah(o.price * o.qty - lineDiscount)}
                        </p>
                        <p className="text-[11px] font-medium text-emerald-600">
                          -{formatRupiah(lineDiscount)}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm font-bold text-gray-900">
                        {formatRupiah(o.price * o.qty)}
                      </p>
                    );
                  })()}
                </div>
              </div>
            </li>
          ))
        )}
      </ul>

      {/* Summary */}
      <div className="shrink-0 space-y-3 border-t border-gray-100 p-5">
        <dl className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-gray-500">Subtotal ({cartTotalQty} qty)</dt>
            <dd className="font-medium text-gray-800">{formatRupiah(cartSubtotal)}</dd>
          </div>
          {discountValue > 0 && (
            <div className="flex items-center justify-between text-emerald-600">
              <dt className="truncate">
                Diskon{appliedDiscount ? `  ·  ${appliedDiscount.name}` : ""}
              </dt>
              <dd className="font-medium">-{formatRupiah(discountValue)}</dd>
            </div>
          )}
          {memberDiscountValue > 0 && (
            <div className="flex items-center justify-between text-amber-600">
              <dt className="truncate">
                Member{memberTier ? `  ·  ${memberTier.name}` : ""}
              </dt>
              <dd className="font-medium">-{formatRupiah(memberDiscountValue)}</dd>
            </div>
          )}
          {redeemDiscountValue > 0 && (
            <div className="flex items-center justify-between text-amber-600">
              <dt className="truncate">Tukar {formatPoints(appliedPoints)} poin</dt>
              <dd className="font-medium">-{formatRupiah(redeemDiscountValue)}</dd>
            </div>
          )}
          <div className="flex items-end justify-between border-t border-dashed border-gray-200 pt-2.5">
            <dt className="text-base font-semibold text-gray-800">Total</dt>
            <dd className="text-xl font-bold text-blue-600">{formatRupiah(total)}</dd>
          </div>
        </dl>

        <button
          type="button"
          disabled={itemCount === 0}
          onClick={() => {
            setShowCart(false);
            setPaid("");
            setShowPay(true);
          }}
          className="flex h-12 w-full items-center justify-between rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="text-sm font-semibold">Bayar</span>
          <span className="flex items-center gap-1 text-sm font-bold">
            {formatRupiah(total)}
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>
      </div>
    </>
  );

  const {
    submit: submitCheckout,
    reset: resetCheckout,
    result: checkoutResult,
    isSubmitting,
    errorMessage: checkoutError,
  } = useCheckout();

  // TODO: ambil dari auth state, mis. useSelector((s: RootState) => s.auth.user?.id)
  const session = useSession();
  const userId = Number(session.userId);

  const canCheckout = selectedCartId !== null && storeId !== null;

  const closePay = () => {
    if (isSubmitting) return;
    setShowPay(false);
    setShowWhatsApp(false);
    setCustomer("");
    setCustomerId("");
    setPointsToRedeem("");
    setUseAllPoints(false);
    setPaid("");
    setDiscountId(null);
    setIsDebtMode(false);
    setDebtDueDate("");
    setDebtNote("");
    resetCheckout();
  };

  const handleConfirm = async () => {
    if (selectedCartId === null || storeId === null) return;
    const detail = await submitCheckout({
      cartId: selectedCartId,
      storeId,
      userId,
      customerName: customer,
      customerId: selectedCustomer?.id ?? null,
      payMethodLabel: isDebtMode ? "DEBT" : activePayMethod?.label ?? payMethod,
      total,
      paidAmount: isDebtMode ? debtDownPayment : paidNumber,
      discount: discountValue,
      discountId: appliedDiscount?.id ?? null,
      taxAmount,
      serviceCharge: serviceAmount,
      pointsToRedeem: appliedPoints,
      useAllPoints: useAllPoints && appliedPoints > 0,
      createDebt: isDebtMode,
      debtDownPayment,
      debtDueDate: isDebtMode ? debtDueDate || null : null,
      debtNote: isDebtMode ? debtNote : null,
    });
    if (detail) {
     await afterCheckout();
    }
  };

  // ===== Cetak struk =====
  // Nama/alamat/telepon mengikuti toko yang sedang dipilih di header.
  // (`useStoreReceipt` sudah dipanggil di atas untuk nama toko.)
  const [receipt, setReceipt] = useState<Omit<ReceiptOrder, "order_number" | "total"> | null>(null);
  const [showWhatsApp, setShowWhatsApp] = useState(false);

  // Salin isi keranjang sebelum checkout
  const saveReceipt = () =>
    setReceipt({
      created_at: new Date().toISOString(),
      shipping_name: customer,
      items: cartLines.map((l) => ({
        product_name: l.name,
        qty: l.qty,
        price: Number(l.price),
        subtotal: Number(l.price) * l.qty,
      })),
      subtotal: cartSubtotal,
      shipping_cost: 0,
      discount: discountValue,
      discount_name: appliedDiscount?.name ?? null,
      member_discount: memberDiscountValue,
      membership_tier_name: memberTier?.name ?? null,
      redeem_discount: Number(checkoutResult?.order.redeem_discount ?? redeemDiscountValue),
      points_redeemed: Number(checkoutResult?.order.points_redeemed ?? appliedPoints),
      points_earned: Number(checkoutResult?.order.points_earned ?? 0),
      points_balance:
        checkoutResult?.order.points_balance != null
          ? Number(checkoutResult.order.points_balance)
          : null,
      tax_amount: taxAmount,
      service_charge: serviceAmount,
    });

  const handlePrint = () => {
    if (!checkoutResult || !receipt) return;
    printReceipt({
      order: {
        ...receipt,
        order_number: checkoutResult.order.order_number,
        total: Number(checkoutResult.order.total ?? 0),
      },
      // Struk dicetak dengan toko yang dipakai saat checkout.
      store: resolveStore(storeId),
      paperWidth,
      paymentLabel:
        checkoutResult.order.payment_method_id === "DEBT"
          ? "Hutang"
          : activePayMethod?.label ?? payMethod,
      paidAmount: Number(checkoutResult.payment?.paid_amount ?? 0),
      // Struk kasbon menampilkan sisa hutang, bukan kembalian.
      changeAmount: checkoutResult.debt
        ? undefined
        : Number(checkoutResult.payment?.change_amount ?? 0),
      paymentStatusLabel: checkoutResult.debt
        ? `Hutang ${checkoutResult.debt.debt_number} · sisa ${formatRupiah(
            Number(checkoutResult.debt.remaining_amount ?? 0),
          )}`
        : undefined,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-100 lg:h-screen lg:overflow-hidden">
      <Header />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left: Products */}
        <section className="flex min-w-0 flex-1 flex-col p-4 pb-24 sm:p-6 sm:pb-24 lg:overflow-hidden lg:pb-6">
          {/* Category pills */}
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <div className="flex min-w-max gap-2">
              {[{ id: null as number | null, category: "Semua" }, ...categories].map((c) => (
                <button
                  key={c.id ?? "all"}
                  type="button"
                  onClick={() => handleCategoryChange(c.id)}
                  className={
                    categoryId === c.id
                      ? "rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-blue-200"
                      : "rounded-full bg-white px-5 py-2 text-sm font-medium text-gray-600 shadow-sm transition hover:bg-blue-50 hover:text-blue-600"
                  }
                >
                  {c.category}
                </button>
              ))}
            </div>
            {!isCategoriesLoading && categories.length === 0 && (
              <p className="mt-2 flex items-center gap-1.5 px-1 text-xs text-gray-400">
                <Tag className="h-3.5 w-3.5" />
                Belum ada kategori di {storeLabel}
              </p>
            )}
          </div>

          {/* Section title + search */}
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="hidden sm:block">
              <h2 className="text-base font-semibold leading-tight text-gray-800">Semua Menu</h2>
              <p className="flex items-center gap-1 text-xs leading-tight text-gray-500">
                <MapPin className="h-3 w-3 text-blue-600" />
                {storeLabel}  ·  {totalItems} produk
                {isFetching && "  ·  memperbarui..."}
              </p>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative w-full sm:max-w-[14rem]">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                <input
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Cari produk..."
                  className="h-8 w-full rounded-lg bg-white pl-8 pr-3 text-xs text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <BarcodeScanner onScan={scanBarcode} disabled={isCartBusy || storeId === null} />
            </div>
          </div>

          {/* Product grid */}
          {isLoading ? (
            <p className="mt-10 text-center text-sm text-gray-400">Memuat produk...</p>
          ) : isError ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={AlertCircle}
                tone="error"
                title="Gagal memuat produk"
                description="Periksa koneksi lalu coba lagi."
                action={
                  <button
                    onClick={() => refetch()}
                    className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                  >
                    Coba lagi
                  </button>
                }
              />
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={PackageSearch}
                title="Produk tidak ditemukan"
                description={
                  query || categoryId !== null
                    ? "Coba kata kunci atau kategori lain."
                    : `Belum ada produk di ${storeLabel}.`
                }
              />
            </div>
          ) : (
            <div className="mt-4 grid flex-1 grid-cols-2 content-start gap-4 sm:grid-cols-4 lg:overflow-y-auto lg:p-1">
              {products.map((p) => {
                const qty = qtyByProduct.get(p.id) ?? 0;
                const selected = qty > 0;
                const outOfStock = p.stock <= 0;
                const line = cartLines.find((l) => l.storeProductId === p.id);
                return (
                  <div
                    key={p.id}
                    className={
                      selected
                        ? "group relative flex flex-col rounded-3xl border-2 border-blue-500 bg-blue-50/50 p-3 shadow-lg shadow-blue-100 transition"
                        : "group relative flex flex-col rounded-3xl border-2 border-transparent bg-white p-3 shadow-sm ring-1 ring-gray-100 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
                    }
                  >
                    {/* Image area */}
                    <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-blue-50 to-white">
                      {p.image_url ? (
                        <img
                          src={resolveImageUrl(p.image_url) ?? ""}
                          alt={p.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <>
                          <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-200/40" />
                          <div className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-blue-200/30" />
                          <Package className="relative h-12 w-12 text-blue-600 drop-shadow-md transition duration-300 group-hover:-rotate-6 group-hover:scale-110" />
                        </>
                      )}

                      <span className="absolute left-2 top-2 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-blue-600 backdrop-blur">
                        {getCategoryName(p.category_id)}
                      </span>

                      {outOfStock && (
                        <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-bold text-red-500">
                          Habis
                        </span>
                      )}
                    </div>

                    {/* Body */}
                    <div className="mt-3 flex flex-1 flex-col px-1">
                      <p className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-gray-800">
                        {p.name}
                      </p>
                      <p
                        className={`mt-1 text-xs ${
                          p.is_low_stock ? "font-medium text-red-500" : "text-gray-400"
                        }`}
                      >
                        Stok: {p.stock}
                        {p.is_low_stock && " (menipis)"}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <p className="leading-none">
                          <span className="text-xs font-semibold text-blue-600">Rp </span>
                          <span className="text-base font-bold text-gray-900">
                            {Number(p.selling_price).toLocaleString("id-ID")}
                          </span>
                        </p>

                        {selected && line ? (
                          <div className="inline-flex h-9 items-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-200">
                            <button
                              type="button"
                              disabled={isCartBusy}
                              onClick={() => changeQty(line, -1)}
                              className="flex h-9 w-8 items-center justify-center rounded-l-xl transition hover:bg-blue-700 disabled:opacity-50"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-5 text-center text-sm font-bold">{qty}</span>
                            <button
                              type="button"
                              disabled={isCartBusy || qty >= p.stock}
                              onClick={() => addToCart(p.id)}
                              className="flex h-9 w-8 items-center justify-center rounded-r-xl transition hover:bg-blue-700 disabled:opacity-50"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={outOfStock || isCartBusy}
                            onClick={() => addToCart(p.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Plus className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {!isLoading && !isError && totalItems > 0 && (
            <div className="mt-3 flex shrink-0 items-center justify-between text-xs text-gray-500">
              <span>
                {from}–{to} dari {totalItems}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm transition hover:text-blue-600 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span>
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => goToPage(currentPage + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm transition hover:text-blue-600 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right: Order panel (desktop only) */}
        <aside className="hidden min-h-0 w-full lg:flex lg:w-[26rem] lg:shrink-0 lg:p-4 lg:pl-0">
          <div className="flex w-full flex-col overflow-y-auto rounded-3xl bg-white shadow-xl shadow-blue-100/60 lg:h-full">
            {orderPanel}
          </div>
        </aside>
      </div>

      {/* Tombol buka pesanan (mobile) */}
      <div className="fixed inset-x-4 bottom-4 z-30 lg:hidden">
        <button
          type="button"
          onClick={() => setShowCart(true)}
          className="flex h-14 w-full items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-white shadow-xl shadow-blue-300 transition active:scale-[0.99]"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
              <ShoppingBag className="h-4 w-4" />
            </span>
            Lihat Pesanan  ·  {itemCount} item
          </span>
          <span className="flex items-center gap-1 text-sm font-bold">
            {formatRupiah(total)}
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>
      </div>

      {/* Modal Pesanan (mobile) */}
      {showCart && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/50 p-4 backdrop-blur-sm sm:items-center lg:hidden"
          onClick={() => setShowCart(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-md flex-col overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 justify-end px-3 pt-3">
              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {orderPanel}
          </div>
        </div>
      )}

      {/* Modal Pembayaran */}
      {showPay && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/50 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closePay}
        >
          <div
            className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {checkoutResult ? (
              /* ===== Tampilan sukses ===== */
              <div className="flex flex-col items-center px-4 py-8 text-center sm:px-6 sm:py-10">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-50 text-green-500">
                  <CheckCircle2 className="h-10 w-10" strokeWidth={1.5} />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-gray-800 sm:text-xl">
                  {checkoutResult.debt
                    ? "Transaksi & Hutang Tercatat"
                    : "Pembayaran Berhasil"}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  No. Pesanan{" "}
                  <span className="font-semibold text-blue-600">
                    {checkoutResult.order.order_number}
                  </span>
                </p>

                <dl className="mt-6 w-full max-w-sm space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Total</dt>
                    <dd className="font-semibold text-gray-800">
                      {formatRupiah(Number(checkoutResult.order.total ?? 0))}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Dibayar</dt>
                    <dd className="font-semibold text-gray-800">
                      {formatRupiah(Number(checkoutResult.payment?.paid_amount ?? 0))}
                    </dd>
                  </div>
                  {checkoutResult.debt ? (
                    <div className="flex justify-between border-t border-dashed border-gray-200 pt-2">
                      <dt className="text-gray-500">Sisa hutang</dt>
                      <dd className="font-bold text-amber-600">
                        {formatRupiah(
                          Number(checkoutResult.debt.remaining_amount ?? 0),
                        )}
                      </dd>
                    </div>
                  ) : (
                    <div className="flex justify-between border-t border-dashed border-gray-200 pt-2">
                      <dt className="text-gray-500">Kembalian</dt>
                      <dd className="font-bold text-blue-600">
                        {formatRupiah(Number(checkoutResult.payment?.change_amount ?? 0))}
                      </dd>
                    </div>
                  )}
                </dl>

                {(Number(checkoutResult.order.points_redeemed ?? 0) > 0 ||
                  Number(checkoutResult.order.points_earned ?? 0) > 0 ||
                  checkoutResult.order.points_balance != null) && (
                  <div className="mt-4 w-full max-w-sm rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                      <Crown className="h-3.5 w-3.5" />
                      Point Loyalty
                    </p>
                    <ul className="mt-1.5 space-y-1 text-sm text-amber-800">
                      {Number(checkoutResult.order.points_redeemed ?? 0) > 0 && (
                        <li className="flex justify-between">
                          <span>Point ditukar</span>
                          <span className="font-semibold">
                            {formatPoints(Number(checkoutResult.order.points_redeemed ?? 0))}
                          </span>
                        </li>
                      )}
                      {Number(checkoutResult.order.points_earned ?? 0) > 0 && (
                        <li className="flex justify-between">
                          <span>Point didapat</span>
                          <span className="font-semibold text-emerald-600">
                            +{formatPoints(Number(checkoutResult.order.points_earned ?? 0))}
                          </span>
                        </li>
                      )}
                      {checkoutResult.order.points_balance != null && (
                        <li className="flex justify-between border-t border-amber-200 pt-1">
                          <span>Saldo point</span>
                          <span className="font-bold">
                            {formatPoints(Number(checkoutResult.order.points_balance))}
                          </span>
                        </li>
                      )}
                    </ul>
                  </div>
                )}

                {checkoutResult.debt && (
                  <div className="mt-4 w-full max-w-sm rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                      <HandCoins className="h-3.5 w-3.5" />
                      Hutang Pelanggan
                    </p>
                    <dl className="mt-1.5 space-y-1 text-sm text-amber-800">
                      <div className="flex justify-between">
                        <dt>No. Hutang</dt>
                        <dd className="font-semibold">
                          {checkoutResult.debt.debt_number}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt>DP dibayar</dt>
                        <dd className="font-semibold">
                          {formatRupiah(
                            Number(checkoutResult.debt.paid_amount ?? 0),
                          )}
                        </dd>
                      </div>
                      <div className="flex justify-between border-t border-amber-200 pt-1">
                        <dt>Sisa hutang</dt>
                        <dd className="font-bold">
                          {formatRupiah(
                            Number(checkoutResult.debt.remaining_amount ?? 0),
                          )}
                        </dd>
                      </div>
                      {checkoutResult.debt.due_date && (
                        <div className="flex justify-between">
                          <dt>Jatuh tempo</dt>
                          <dd className="font-semibold">
                            {checkoutResult.debt.due_date}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <p className="mt-1.5 text-[11px] text-amber-700">
                      Pantau dan catat cicilan di menu Orang → Hutang.
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePrint}
                  className="mt-8 flex h-12 w-full max-w-sm items-center justify-center gap-2 rounded-xl border border-blue-600 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  <Printer className="h-5 w-5" />
                  Cetak Struk
                </button>

                {storeId !== null && (
                  <button
                    type="button"
                    onClick={() => setShowWhatsApp(true)}
                    className="mt-3 flex h-12 w-full max-w-sm items-center justify-center gap-2 rounded-xl border border-emerald-600 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  >
                    <MessageCircle className="h-5 w-5" />
                    Kirim Struk via WhatsApp
                  </button>
                )}

                <button
                  type="button"
                  onClick={closePay}
                  className="mt-3 h-12 w-full max-w-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600"
                >
                  Selesai
                </button>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-5 sm:px-6 sm:pb-4 sm:pt-6">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-gray-800 sm:text-xl">Pembayaran</h3>
                    <p className="mt-0.5 text-sm text-gray-500">
                      <span className="font-medium text-blue-600">#{selectedCartId}</span>  ·  {itemCount}{" "}
                      item
                      <span className="hidden lg:inline">  ·  {orderType}</span>
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-400">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{storeLabel}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closePay}
                    disabled={isSubmitting}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid gap-4 px-4 pb-2 sm:px-6 md:grid-cols-2 md:gap-8">
                  {/* Kolom kiri */}
                  <div className="space-y-4 sm:space-y-5">
                    <div>
                      <label htmlFor="customer" className="mb-1 block text-sm font-medium text-gray-700">
                        Nama Customer
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <select
                          id="customer"
                          name="customer"
                          value={customerId}
                          onChange={(e) => {
                            const id = e.target.value;
                            const picked = customerOptions.find(
                              (c) => String(c.id) === id,
                            );
                            setCustomerId(id);
                            setCustomer(picked?.name ?? "");
                            setPointsToRedeem("");
                            setUseAllPoints(false);
                          }}
                          disabled={isSubmitting || isCustomersLoading}
                          className="w-full appearance-none rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-10 text-base text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-50 disabled:text-gray-400 sm:text-sm"
                        >
                          <option value="">
                            {isCustomersLoading ? "Memuat customer..." : "Umum / Tanpa nama"}
                          </option>
                          {customerOptions.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                              {c.customer_code ? ` (${c.customer_code})` : ""}
                              {c.is_member ? "  ·  Member" : ""}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      </div>

                      {/* Cari member di toko ini (bisa lewat nomor keanggotaan). */}
                      <details className="mt-2 rounded-xl bg-gray-50 px-3 py-2">
                        <summary className="cursor-pointer text-xs font-semibold text-blue-600">
                          Cari member / nomor keanggotaan
                        </summary>
                        <MemberLookup
                          storeId={storeId}
                          disabled={isSubmitting}
                          onPick={(picked) => {
                            setCustomerId(String(picked.id));
                            setCustomer(picked.name);
                            setPointsToRedeem("");
                            setUseAllPoints(false);
                          }}
                        />
                      </details>

                      {selectedCustomer?.is_member && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600">
                          <Crown className="h-3.5 w-3.5 shrink-0" />
                          {memberTier
                            ? `${tierLabel(memberTier)}  ·  diskon ${formatRupiah(memberDiscountValue)}`
                            : "Member aktif, tetapi belum ada tier yang cocok."}
                        </p>
                      )}
                    </div>

                    {/* Loyalty point: hanya untuk member aktif & program aktif. */}
                    {selectedCustomer?.is_member && checkoutInfo?.is_member && checkoutInfo.loyalty_enabled && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-800">
                              <Crown className="h-4 w-4" />
                              Point Loyalty
                            </p>
                            <p className="mt-0.5 text-xs text-amber-700">
                              Saldo{" "}
                              <span className="font-semibold">
                                {formatPoints(checkoutInfo.points)} poin
                              </span>
                              {checkoutInfo.membership_number
                                ? `  ·  ${checkoutInfo.membership_number}`
                                : ""}
                            </p>
                          </div>
                          {isMemberInfoLoading && (
                            <span className="text-xs text-amber-600">Memuat...</span>
                          )}
                        </div>

                        {redeemBlocked ? (
                          <p className="mt-2 text-xs text-amber-700">
                            Point belum bisa ditukar ({checkoutInfo.redeem_blocked_reason}).
                          </p>
                        ) : affordablePoints < minRedeem ? (
                          <p className="mt-2 text-xs text-amber-700">
                            Belanja belum mencukupi untuk menukar minimal {formatPoints(minRedeem)} poin.
                          </p>
                        ) : (
                          <div className="mt-3 space-y-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                max={Math.min(requestablePoints, affordablePoints)}
                                step={1}
                                value={useAllPoints ? String(requestablePoints) : pointsToRedeem}
                                onChange={(e) => {
                                  setUseAllPoints(false);
                                  setPointsToRedeem(e.target.value);
                                }}
                                disabled={isSubmitting}
                                placeholder={`Maks ${formatPoints(Math.min(requestablePoints, affordablePoints))}`}
                                className="min-w-0 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-base text-gray-800 placeholder-gray-400 focus:border-amber-500 focus:outline-none sm:text-sm"
                              />
                              <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => setUseAllPoints((v) => !v)}
                                className={
                                  useAllPoints
                                    ? "shrink-0 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white"
                                    : "shrink-0 rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700"
                                }
                              >
                                Pakai semua
                              </button>
                            </div>
                            <p className="text-xs text-amber-700">
                              {appliedPoints > 0
                                ? `Menukar ${formatPoints(appliedPoints)} poin = potongan ${formatRupiah(redeemDiscountValue)}`
                                : `1 poin = ${formatRupiah(redeemValue)}`}
                              {estimatedEarn > 0
                                ? `  ·  estimasi dapat ${formatPoints(estimatedEarn)} poin`
                                : ""}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Dropdown diskon hanya tampil bila ada diskon yang berlaku. */}
                    {availableDiscounts.length > 0 && (
                      <div>
                        <label htmlFor="discount" className="mb-1 block text-sm font-medium text-gray-700">
                          Diskon
                        </label>
                        <div className="relative">
                          <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <select
                            id="discount"
                            value={appliedDiscount?.id ?? ""}
                            onChange={(e) =>
                              setDiscountId(e.target.value ? Number(e.target.value) : null)
                            }
                            disabled={isSubmitting}
                            className="w-full appearance-none rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-10 text-base text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-50 disabled:text-gray-400 sm:text-sm"
                          >
                            <option value="">Tanpa diskon</option>
                            {availableDiscounts.map((rule) => (
                              <option key={rule.id} value={rule.id}>
                                {rule.name}  ·  {discountValueLabel(rule)}
                                {rule.scope !== "ORDER" ? ` (${SCOPE_LABEL[rule.scope]})` : ""}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        </div>
                      </div>
                    )}

                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 p-4 text-white shadow-lg shadow-blue-200 sm:p-5">
                      <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
                      <div className="absolute -bottom-10 right-10 h-20 w-20 rounded-full bg-white/10" />
                      <p className="relative text-sm text-blue-100">Total Tagihan</p>
                      <p className="relative mt-1 text-2xl font-bold sm:text-3xl">{formatRupiah(total)}</p>

                      {(serviceAmount > 0 ||
                        taxAmount > 0 ||
                        discountValue > 0 ||
                        memberDiscountValue > 0 ||
                        redeemDiscountValue > 0) && (
                        <div className="relative mt-3 space-y-1 border-t border-white/20 pt-2 text-xs text-blue-50">
                          <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span>{formatRupiah(cartSubtotal)}</span>
                          </div>
                          {serviceAmount > 0 && (
                            <div className="flex justify-between">
                              <span>Biaya layanan ({serviceRate}%)</span>
                              <span>{formatRupiah(serviceAmount)}</span>
                            </div>
                          )}
                          {taxAmount > 0 && (
                            <div className="flex justify-between">
                              <span>PPN ({taxRate}%)</span>
                              <span>{formatRupiah(taxAmount)}</span>
                            </div>
                          )}
                          {discountValue > 0 && (
                            <div className="flex justify-between gap-2">
                              <span className="truncate">
                                Diskon{appliedDiscount ? `  ·  ${appliedDiscount.name}` : ""}
                              </span>
                              <span className="shrink-0">-{formatRupiah(discountValue)}</span>
                            </div>
                          )}
                          {memberDiscountValue > 0 && (
                            <div className="flex justify-between gap-2">
                              <span className="truncate">
                                Member{memberTier ? `  ·  ${memberTier.name}` : ""}
                              </span>
                              <span className="shrink-0">-{formatRupiah(memberDiscountValue)}</span>
                            </div>
                          )}
                          {redeemDiscountValue > 0 && (
                            <div className="flex justify-between gap-2">
                              <span className="truncate">
                                Tukar {formatPoints(appliedPoints)} poin
                              </span>
                              <span className="shrink-0">-{formatRupiah(redeemDiscountValue)}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Kolom kanan */}
                  <div className="space-y-4 sm:space-y-5">
                    <div>
                      <label htmlFor="paid" className="mb-1 block text-sm font-medium text-gray-700">
                        {isDebtMode ? "DP / Uang Muka (opsional)" : "Jumlah Dibayar"}
                      </label>
                      <div className="flex">
                        <span className="flex items-center rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 px-4 text-sm font-semibold text-blue-600">
                          Rp
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          id="paid"
                          name="paid"
                          disabled={(!isCashActive && !isDebtMode) || isSubmitting}
                          value={paidNumber ? paidNumber.toLocaleString("id-ID") : ""}
                          onChange={(e) => setPaid(e.target.value.replace(/\D/g, ""))}
                          placeholder="0"
                          className="min-w-0 w-full rounded-r-xl border border-gray-300 px-4 py-3 text-lg font-semibold text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-50 disabled:text-gray-500"
                        />
                      </div>

                      {isCashActive && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {quickAmounts.map((a, i) => (
                            <button
                              key={a}
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => setPaid(String(a))}
                              className="rounded-full bg-gray-100 px-3.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                            >
                              {i === 0 ? "Uang Pas" : formatRupiah(a)}
                            </button>
                          ))}
                        </div>
                      )}

                      {isDebtMode && (
                        <p className="mt-2 text-xs text-amber-700">
                          Kosongkan bila belum ada DP. Sisa tagihan otomatis
                          menjadi hutang pelanggan.
                        </p>
                      )}
                    </div>

                    {isDebtMode ? (
                      <div className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-3.5">
                        <span className="text-sm font-medium text-amber-700">
                          Sisa menjadi hutang
                        </span>
                        <span className="text-lg font-bold text-amber-700">
                          {formatRupiah(debtRemaining)}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3 rounded-2xl bg-blue-50 px-4 py-3.5">
                        <span className="text-sm font-medium text-gray-600">Kembalian</span>
                        <span className="text-lg font-bold text-blue-600">{formatRupiah(change)}</span>
                      </div>
                    )}

                    {/* Metode pembayaran di kanan, di bawah kembalian. */}
                    <div>
                      <p className="mb-2 text-sm font-medium text-gray-700">Metode Pembayaran</p>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {isPayMethodsLoading && payMethods.length === 0 ? (
                          <p className="col-span-full text-xs text-gray-400">Memuat metode pembayaran...</p>
                        ) : payMethods.length === 0 ? (
                          <p className="col-span-full text-xs text-gray-400">
                            Belum ada metode pembayaran aktif. Hubungi admin.
                          </p>
                        ) : (
                          payMethods.map(({ code, label, icon: Icon }) => (
                            <button
                              key={code}
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => {
                                setIsDebtMode(false);
                                setPayMethod(code);
                              }}
                              className={
                                !isDebtMode && activePayMethod?.code === code
                                  ? "flex flex-col items-center gap-1.5 rounded-2xl border-2 border-blue-600 bg-blue-50 py-3 text-xs font-semibold text-blue-600"
                                  : "flex flex-col items-center gap-1.5 rounded-2xl border-2 border-gray-200 py-3 text-xs font-medium text-gray-500 transition hover:border-blue-300 hover:text-blue-600 disabled:opacity-50"
                              }
                            >
                              <Icon className="h-5 w-5" />
                              {label}
                            </button>
                          ))
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setIsDebtMode(true);
                          setPayMethod("DEBT");
                        }}
                        className={
                          isDebtMode
                            ? "mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-amber-500 bg-amber-50 py-3 text-sm font-semibold text-amber-700"
                            : "mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-gray-200 py-3 text-sm font-medium text-gray-500 transition hover:border-amber-300 hover:text-amber-600 disabled:opacity-50"
                        }
                      >
                        <HandCoins className="h-5 w-5" />
                        Hutang / Kasbon
                      </button>

                      {isDebtMode && (
                        <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                          <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-800">
                            <HandCoins className="h-4 w-4" />
                            Hutang atas nama pelanggan
                          </p>
                          <p className="mt-0.5 text-xs text-amber-700">
                            {selectedCustomer
                              ? `Sisa ${formatRupiah(debtRemaining)} akan dicatat sebagai hutang ${selectedCustomer.name}.`
                              : "Pilih pelanggan di kolom kiri. Hutang tidak bisa atas nama Umum."}
                          </p>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-medium text-amber-800">
                                Jatuh Tempo (opsional)
                              </label>
                              <div className="relative">
                                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500" />
                                <input
                                  type="date"
                                  value={debtDueDate}
                                  onChange={(e) => setDebtDueDate(e.target.value)}
                                  disabled={isSubmitting}
                                  className="w-full rounded-xl border border-amber-300 bg-white py-2 pl-9 pr-3 text-base text-gray-800 focus:border-amber-500 focus:outline-none disabled:opacity-60 sm:text-sm"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-amber-800">
                                Catatan (opsional)
                              </label>
                              <input
                                value={debtNote}
                                onChange={(e) => setDebtNote(e.target.value)}
                                disabled={isSubmitting}
                                placeholder="Mis. kasbon pelanggan"
                                className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-base text-gray-800 placeholder-gray-400 focus:border-amber-500 focus:outline-none disabled:opacity-60 sm:text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* QR dinamis untuk metode QRIS (nominal = total). */}
                      {isQrisSelected && (
                        <div className="mt-3 rounded-2xl border border-gray-200 bg-white p-4 text-center">
                          {isQrisQrLoading ? (
                            <p className="text-xs text-gray-400">Menyiapkan QRIS...</p>
                          ) : isQrisQrError ? (
                            <p className="text-xs font-medium text-red-600">
                              Gagal memuat QRIS. Coba lagi.
                            </p>
                          ) : qrisQrData?.data ? (
                            <>
                              <img
                                src={`data:image/png;base64,${qrisQrData.data.image_base64}`}
                                alt={`QRIS ${formatRupiah(Number(qrisQrData.data.amount))}`}
                                className="mx-auto h-44 w-44 sm:h-48 sm:w-48"
                              />
                              <p className="mt-2 text-sm font-semibold text-gray-800">
                                {formatRupiah(Number(qrisQrData.data.amount))}
                              </p>
                              {qrisQrData.data.merchant_name && (
                                <p className="text-xs text-gray-500">
                                  {qrisQrData.data.merchant_name}
                                </p>
                              )}
                              <p className="mt-1 text-[11px] text-gray-400">
                                Minta pelanggan memindai QR untuk membayar.
                              </p>
                            </>
                          ) : (
                            <p className="text-xs text-gray-400">
                              QRIS dinamis belum diaktifkan di pengaturan toko.
                            </p>
                          )}
                        </div>
                      )}

                      {needsCashSession && (
                        <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-amber-800">
                                Sesi kas belum dibuka
                              </p>
                              <p className="mt-0.5 text-xs text-amber-700">
                                {isDebtMode
                                  ? "DP tunai pada mode hutang memerlukan sesi kas terbuka."
                                  : "Pembayaran tunai memerlukan sesi kas terbuka."}{" "}
                                Masukkan saldo awal untuk membuka sesi.
                              </p>
                              {cashOpenError && (
                                <p className="mt-2 text-xs font-medium text-red-600">
                                  {cashOpenError}
                                </p>
                              )}
                              <div className="mt-2 flex items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={cashOpeningAmount}
                                  onChange={(e) =>
                                    setCashOpeningAmount(e.target.value)
                                  }
                                  placeholder="Saldo awal kas"
                                  className="h-9 min-w-0 flex-1 rounded-xl border border-amber-300 bg-white px-3 text-base text-gray-800 focus:border-amber-500 focus:outline-none sm:text-sm"
                                />
                                <button
                                  type="button"
                                  onClick={handleOpenCashSession}
                                  disabled={isOpeningCashSession}
                                  className="h-9 shrink-0 rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
                                >
                                  {isOpeningCashSession
                                    ? "Membuka..."
                                    : "Buka Sesi"}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer (sticky supaya tombol Bayar selalu terlihat) */}
                <div className="sticky bottom-0 mt-2 border-t border-gray-100 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
                  {(checkoutError ||
                    !canCheckout ||
                    needsCashSession ||
                    (isDebtMode && !selectedCustomer)) && (
                    <p className="mb-3 flex items-center gap-1.5 text-sm text-red-500">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {checkoutError ??
                        (storeId === null
                          ? "Pilih toko tertentu sebelum checkout."
                          : !canCheckout
                            ? "Belum ada pesanan yang dipilih."
                            : isDebtMode && !selectedCustomer
                              ? "Pilih pelanggan terlebih dahulu untuk mencatat hutang."
                              : "Buka sesi kas terlebih dahulu untuk pembayaran tunai/DP tunai.")}
                    </p>
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={closePay}
                      disabled={isSubmitting}
                      className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        saveReceipt();
                        handleConfirm();
                      }}
                      disabled={
                        !canCheckout ||
                        isSubmitting ||
                        needsCashSession ||
                        (isCashActive && paidNumber < total) ||
                        (isDebtMode && !selectedCustomer)
                      }
                      className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-5 w-5" />
                      {isSubmitting
                        ? "Memproses..."
                        : isDebtMode
                          ? "Konfirmasi Hutang"
                          : "Bayar"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showWhatsApp && checkoutResult && storeId !== null && (
        <WhatsAppReceiptDialog
          storeId={storeId}
          orderId={Number(checkoutResult.order.id)}
          orderNumber={checkoutResult.order.order_number}
          onClose={() => setShowWhatsApp(false)}
        />
      )}
    </div>
  );
}
