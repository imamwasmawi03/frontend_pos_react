import { Link } from "react-router";
import {
  Plus,
  Search,
  Eye,
  Printer,
  ChevronLeft,
  ChevronRight,
  // ChevronDown,
  ReceiptText,
  Banknote,
  QrCode,
  CreditCard,
  Landmark,
  Loader2,
  // RotateCcw,
  X,
  type LucideIcon,
} from "lucide-react";
import DashboardLayout from "../layout/layout";

import type {   Order as OrderData,
  OrderItem,
  OrderStatus, } from "../../types/dto_order";
import {  useOrder,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  countItems,
  formatDateTime,
  formatRupiah,
  isCompletedStatus,
  isPaidStatus, } from "../../hooks/order_hook";
import { printReceipt, type PaperWidth, type StoreInfo } from "../../utils/print_receipt";
import { useStoreReceipt } from "../../hooks/store_receipt_hook";


const statusStyle: Record<OrderStatus, string> = {
  COMPLETED: "bg-blue-50 text-blue-600",
  PROCESSING: "bg-indigo-50 text-indigo-600",
  SHIPPED: "bg-indigo-50 text-indigo-600",
  PENDING: "bg-amber-50 text-amber-600",
  CANCELLED: "bg-red-50 text-red-500",
};

const statusDot: Record<OrderStatus, string> = {
  COMPLETED: "bg-blue-600",
  PROCESSING: "bg-indigo-500",
  SHIPPED: "bg-indigo-500",
  PENDING: "bg-amber-500",
  CANCELLED: "bg-red-500",
};

const statusLabel = (v: string) =>
  ORDER_STATUSES.find((s) => s.value === v)?.label ?? v;

const paymentStatusLabel = (v: string) =>
  PAYMENT_STATUSES.find((s) => s.value === v)?.label ?? v;

const payIcon = (method: string): LucideIcon => {
  switch (method.toUpperCase()) {
    case "QRIS":
      return QrCode;
    case "TRANSFER":
      return Landmark;
    case "CARD":
    case "KARTU":
      return CreditCard;
    default:
      return Banknote;
  }
};

const payLabel = (method: string) => {
  const m = method.toUpperCase();
  if (m === "CASH") return "Tunai";
  if (m === "QRIS") return "QRIS";
  if (m === "TRANSFER") return "Transfer";
  return method;
};

// Page numbers shown (max 5, sliding with the current page)
const pageWindow = (current: number, total: number) => {
  const size = Math.min(5, total);
  let start = Math.max(1, current - Math.floor(size / 2));
  const end = Math.min(total, start + size - 1);
  start = Math.max(1, end - size + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

// Store dicari per id toko order (penting saat daftar menampilkan semua toko).
const handlePrint = (order: OrderData, store: StoreInfo, paperWidth: PaperWidth) =>
  printReceipt({
    order,
    store,
    paperWidth,
    paymentLabel: payLabel(order.payment_method_id),
    paymentStatusLabel: paymentStatusLabel(order.payment_status),
  });

export default function Order() {
  const {
    orders,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    pageTotal,
    isLoading,
    isFetching,
    isError,
    refetch,
    query,
    // filter,
    // hasActiveFilter,
    selectedOrder,
    handleSearch,
    // updateFilter,
    // resetFilter,
    goToPage,
    openDetail,
    closeDetail,
  } = useOrder();

  // Info toko untuk struk, dicari per `order.store_id` order yang dicetak.
  const { resolveStore, paperWidth } = useStoreReceipt();

  const inputCls =
    "rounded-xl border border-transparent bg-gray-100 py-2.5 text-sm text-gray-700 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200";

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Pesanan</h1>
          <p className="text-sm text-gray-500">Pantau semua pesanan dari toko yang dipilih</p>
        </div>
        <Link
          to="/pos"
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          Order Baru
        </Link>
      </div>

      {/* List card */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        {/* Toolbar */}
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold leading-tight text-gray-800">
                Semua Order
                {isFetching && !isLoading && (
                  <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                )}
              </h2>
              <p className="text-sm text-gray-500">{totalItems} order ditemukan</p>
            </div>

            <div className="relative sm:w-72">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Cari no. order atau nama"
                className={`w-full pl-10 pr-4 placeholder-gray-400 ${inputCls}`}
              />
            </div>
          </div>

          {/* Order status filter */}
          {/* <div className="flex flex-wrap items-center gap-2">
            {[{ value: "", label: "Semua" }, ...ORDER_STATUSES].map((s) => (
              <button
                key={s.value || "all"}
                type="button"
                onClick={() => updateFilter({ status: s.value as OrderStatus | "" })}
                className={
                  filter.status === s.value
                    ? "rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-200"
                    : "rounded-full bg-gray-100 px-4 py-2 text-xs font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                }
              >
                {s.label}
              </button>
            ))}
          </div> */}

          {/* Payment + date filter */}
          {/* <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <select
                value={filter.payment_status}
                onChange={(e) =>
                  updateFilter({ payment_status: e.target.value as PaymentStatus | "" })
                }
                className={`w-full appearance-none pl-4 pr-9 sm:w-48 ${inputCls}`}
              >
                <option value="">Semua Pembayaran</option>
                {PAYMENT_STATUSES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filter.start_date}
                max={filter.end_date || undefined}
                onChange={(e) => updateFilter({ start_date: e.target.value })}
                className={`px-3 ${inputCls}`}
              />
              <span className="text-sm text-gray-400">s/d</span>
              <input
                type="date"
                value={filter.end_date}
                min={filter.start_date || undefined}
                onChange={(e) => updateFilter({ end_date: e.target.value })}
                className={`px-3 ${inputCls}`}
              />
            </div>

            {(hasActiveFilter || query) && (
              <button
                type="button"
                onClick={resetFilter}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            )}
          </div> */}
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center gap-2 px-6 pb-12 pt-4 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
            Memuat order...
          </div>
        )}

        {/* Error */}
        {isError && !isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <p className="font-semibold text-gray-800">Gagal memuat order</p>
            <p className="text-sm text-gray-500">Periksa koneksi lalu coba lagi.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !isError && orders.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
              <ReceiptText className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Order tidak ditemukan</p>
            <p className="text-sm text-gray-500">Coba ubah kata kunci, status, atau tanggal.</p>
          </div>
        )}

        {/* Table */}
        {!isLoading && !isError && orders.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Pesanan</th>
                  <th className="px-4 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Bayar</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((o: OrderData) => {
                  const PayIcon = payIcon(o.payment_method_id);
                  return (
                    <tr key={o.id} className="transition hover:bg-blue-50/40">
                      <td className="whitespace-nowrap px-6 py-4">
                        <p className="font-semibold text-blue-600">#{o.order_number}</p>
                        <p className="text-xs text-gray-400">{formatDateTime(o.created_at)}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="font-semibold text-gray-800">{o.shipping_name || "-"}</p>
                        <p className="text-xs text-gray-400">{countItems(o)} item</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-gray-900">
                        {formatRupiah(o.total)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 text-gray-600">
                          <PayIcon className="h-4 w-4 text-gray-400" />
                          {payLabel(o.payment_method_id)}
                        </span>
                        <p
                          className={`text-xs ${
                            isPaidStatus(o.payment_status) ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {paymentStatusLabel(o.payment_status)}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                            statusStyle[o.status] ?? "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              statusDot[o.status] ?? "bg-gray-400"
                            }`}
                          />
                          {statusLabel(o.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openDetail(o)}
                            title="Lihat detail"
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Cetak"
                            onClick={() => handlePrint(o, resolveStore(o.store_id), paperWidth)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!isError && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 p-6 sm:flex-row">
            <div className="text-center sm:text-left">
              <p className="text-sm text-gray-500">
                Menampilkan{" "}
                <span className="font-semibold text-gray-800">
                  {from}–{to}
                </span>{" "}
                dari <span className="font-semibold text-gray-800">{totalItems}</span> order
              </p>
              {orders.length > 0 && (
                <p className="text-xs text-gray-400">
                  Total halaman ini: {formatRupiah(pageTotal)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => goToPage(currentPage - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {pageWindow(currentPage, totalPages).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => goToPage(n)}
                  className={
                    n === currentPage
                      ? "flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-md shadow-blue-200"
                      : "flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                  }
                >
                  {n}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => goToPage(currentPage + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeDetail}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  #{selectedOrder.order_number}
                </h3>
                <p className="text-xs text-gray-400">
                  {formatDateTime(selectedOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isCompletedStatus(selectedOrder.status)
                    ? "bg-blue-50 text-blue-600"
                    : "bg-amber-50 text-amber-600"
                }`}
              >
                {statusLabel(selectedOrder.status)}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isPaidStatus(selectedOrder.payment_status)
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-amber-50 text-amber-600"
                }`}
              >
                {paymentStatusLabel(selectedOrder.payment_status)} ·{" "}
                {payLabel(selectedOrder.payment_method_id)}
              </span>
            </div>

            <p className="mt-4 text-sm text-gray-600">
              Nama:{" "}
              <span className="font-semibold text-gray-800">
                {selectedOrder.shipping_name || "-"}
              </span>
            </p>

            <div className="mt-4 divide-y divide-gray-100 rounded-2xl border border-gray-100">
              {selectedOrder.items.map((it: OrderItem) => (
                <div key={it.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <div>
                    <p className="font-semibold text-gray-800">{it.product_name}</p>
                    <p className="text-xs text-gray-400">
                      {it.qty} × {formatRupiah(it.price)}
                    </p>
                    {Number(it.discount_amount ?? 0) > 0 && (
                      <p className="text-[11px] font-medium text-emerald-600">
                        Diskon{it.discount_name ? ` ${it.discount_name}` : ""} -
                        {formatRupiah(it.discount_amount)}
                      </p>
                    )}
                  </div>
                  <p className="font-semibold text-gray-900">{formatRupiah(it.subtotal)}</p>
                </div>
              ))}
            </div>

            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <dt>Subtotal</dt>
                <dd>{formatRupiah(selectedOrder.subtotal)}</dd>
              </div>
              <div className="flex justify-between text-gray-600">
                <dt>Ongkir</dt>
                <dd>{formatRupiah(selectedOrder.shipping_cost)}</dd>
              </div>
              {Number(selectedOrder.service_charge ?? 0) > 0 && (
                <div className="flex justify-between text-gray-600">
                  <dt>Biaya Layanan</dt>
                  <dd>{formatRupiah(selectedOrder.service_charge)}</dd>
                </div>
              )}
              {Number(selectedOrder.tax_amount ?? 0) > 0 && (
                <div className="flex justify-between text-gray-600">
                  <dt>PPN</dt>
                  <dd>{formatRupiah(selectedOrder.tax_amount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <dt>
                  Diskon
                  {selectedOrder.discount_name ? ` · ${selectedOrder.discount_name}` : ""}
                </dt>
                <dd>-{formatRupiah(selectedOrder.discount)}</dd>
              </div>
              {Number(selectedOrder.member_discount ?? 0) > 0 && (
                <div className="flex justify-between text-amber-600">
                  <dt>
                    Member
                    {selectedOrder.membership_tier_name
                      ? ` · ${selectedOrder.membership_tier_name}`
                      : ""}
                  </dt>
                  <dd>-{formatRupiah(selectedOrder.member_discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-semibold text-gray-900">
                <dt>Total</dt>
                <dd>{formatRupiah(selectedOrder.total)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => handlePrint(selectedOrder, resolveStore(selectedOrder.store_id), paperWidth)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              <Printer className="h-4 w-4" />
              Cetak Struk
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}