import type { ReactNode } from "react";
import {
  AlertCircle,
  BadgeCheck,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSearch,
  History,
  Loader2,
  PackageCheck,
  RotateCcw,
  Search,
  ShieldCheck,
  Store as StoreIcon,
  Undo2,
  type LucideIcon,
  X,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useReturn } from "../../hooks/return_hook";
import {
  RETURN_CONDITION_HINT,
  RETURN_CONDITION_LABEL,
  RETURN_STATUSES,
  RETURN_STATUS_LABEL,
  type AuditLog,
  type ReturnItemCondition,
  type ReturnStatus,
  type SalesReturn,
} from "../../types/dto_return";
import { useSession } from "../../context/SessionContext";
import { useStoreId } from "../../context/StoreContext";
import { useGetPaymentMethodsQuery } from "../../features/payment_method/paymentMethodApi";

const rupiah = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0) || 0);

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const statusBadgeClass = (status: string) => {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-100 text-emerald-700";
    case "REJECTED":
      return "bg-red-100 text-red-700";
    default:
      return "bg-amber-100 text-amber-700";
  }
};

const conditionBadgeClass = (condition: string) => {
  switch (condition) {
    case "RESTOCK":
      return "bg-emerald-100 text-emerald-700";
    case "QUARANTINE":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-red-100 text-red-700";
  }
};

const conditionLabel = (condition: string) =>
  RETURN_CONDITION_LABEL[condition as ReturnItemCondition] ?? condition;

const statusLabel = (status: string) =>
  RETURN_STATUS_LABEL[status as ReturnStatus] ?? status;

const TABS = [
  { key: "create", label: "Buat Retur", icon: Undo2 },
  { key: "history", label: "Riwayat Retur", icon: History },
  { key: "audit", label: "Jejak Audit", icon: ClipboardList },
] as const satisfies readonly {
  key: "create" | "history" | "audit";
  label: string;
  icon: LucideIcon;
}[];

export default function SalesReturnPage() {
  const {
    tab,
    setTab,
    invoiceNumber,
    setInvoiceNumber,
    lookupError,
    invoice,
    lookingUp,
    doLookup,
    draft,
    draftTotal,
    reason,
    setReason,
    formNotes,
    setFormNotes,
    formError,
    creating,
    lastCreated,
    conditions,
    updateDraft,
    toggleDraft,
    handleCreate,
    resetCreateForm,
    history,
    historyLoading,
    historyFetching,
    historyError,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    goToPage,
    resetFilters,
    detail,
    setDetail,
    auditLogs,
    auditLoading,
    approveTarget,
    refundAmount,
    setRefundAmount,
    refundMethod,
    setRefundMethod,
    approveNotes,
    setApproveNotes,
    approveError,
    approving,
    openApprove,
    closeApprove,
    handleApprove,
    rejectTarget,
    rejectionReason,
    setRejectionReason,
    rejectError,
    rejecting,
    openReject,
    closeReject,
    handleReject,
  } = useReturn();

  const { canViewAllStoreData } = useSession();
  const canApprove = canViewAllStoreData;
  const { storeId } = useStoreId();

  const { data: paymentMethods } = useGetPaymentMethodsQuery(
    { page_size: 100, only_active: true, store_id: storeId ?? 0 },
    { skip: storeId === null }
  );

  const paymentOptions = (paymentMethods?.data ?? []).map((pm) => ({
    id: pm.code,
    label: pm.name,
  }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
              <RotateCcw className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Retur &amp; Refund
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Retur barang berdasarkan nomor invoice, dengan persetujuan
                manager dan stok terpisah untuk barang rusak.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
            <ShieldCheck className="h-4 w-4" />
            <span className="font-semibold">Persetujuan oleh Manager</span>
          </div>
        </div>

        {/* Tab */}
        <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-2 shadow-sm">
          {TABS.filter((t) => t.key !== "audit" || canApprove).map(
            ({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  tab === key
                    ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                    : "text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            )
          )}
        </div>

        {/* ===================== BUAT RETUR ===================== */}
        {tab === "create" && (
          <div className="space-y-6">
            <form
              onSubmit={doLookup}
              className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                <FileSearch className="h-5 w-5 text-blue-600" />
                Cari Invoice
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Masukkan nomor invoice (atau ID pesanan) untuk melihat barang
                yang masih bisa diretur.
              </p>

              <div className="mt-4 flex flex-col gap-3 md:flex-row">
                <input
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="Mis. ORD-1796189337596883"
                  className={inputClass}
                />
                <button
                  type="submit"
                  disabled={lookingUp}
                  className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-70"
                >
                  {lookingUp ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Cari
                </button>
              </div>

              {lookupError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {lookupError}
                </div>
              )}
            </form>

            {lastCreated && (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Pengajuan retur {lastCreated.return_number} dibuat.
                  </p>
                  <p>
                    Status <strong>PENDING</strong> — stok dan kas belum
                    berubah sampai manager menyetujui.
                  </p>
                </div>
              </div>
            )}

            {invoice && (
              <>
                <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-gray-800">
                          {invoice.order.order_number}
                        </h2>
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                          {invoice.order.payment_method_id}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                        <StoreIcon className="h-4 w-4" />
                        {invoice.order.store_name} ·{" "}
                        {invoice.order.customer_name ?? "Pelanggan Umum"} ·{" "}
                        {formatDateTime(invoice.order.created_at)}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-gray-500">Total Invoice</p>
                      <p className="text-lg font-bold text-gray-800">
                        {rupiah(invoice.order.total)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Nilai bisa diretur: {rupiah(invoice.refundable_amount)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="border-b text-left text-xs uppercase tracking-wide text-gray-400">
                          <th className="pb-2">Barang</th>
                          <th className="pb-2 text-right">Harga</th>
                          <th className="pb-2 text-center">Qty Invoice</th>
                          <th className="pb-2 text-center">Sudah Retur</th>
                          <th className="pb-2 text-center">Bisa Retur</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoice.items.map((item) => (
                          <tr
                            key={item.order_item_id}
                            className="border-b border-gray-50"
                          >
                            <td className="py-2 font-medium text-gray-800">
                              {item.product_name}
                            </td>
                            <td className="py-2 text-right text-gray-600">
                              {rupiah(item.price)}
                            </td>
                            <td className="py-2 text-center text-gray-600">
                              {item.qty}
                            </td>
                            <td className="py-2 text-center text-gray-600">
                              {item.returned_qty}
                            </td>
                            <td className="py-2 text-center">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  item.returnable_qty > 0
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-gray-100 text-gray-500"
                                }`}
                              >
                                {item.returnable_qty}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {invoice.returns.length > 0 && (
                    <div className="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                      <p className="font-semibold text-gray-700">
                        Riwayat retur invoice ini
                      </p>
                      <ul className="mt-2 space-y-1">
                        {invoice.returns.map((ret) => (
                          <li key={ret.id}>
                            {ret.return_number} ·{" "}
                            <span className="font-medium">
                              {statusLabel(ret.status)}
                            </span>{" "}
                            · {rupiah(ret.total_amount)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {draft.some((d) => d.returnable_qty > 0) ? (
                  <form
                    onSubmit={handleCreate}
                    className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm"
                  >
                    <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                      <PackageCheck className="h-5 w-5 text-blue-600" />
                      Barang yang Diretur
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Pilih barang, tentukan qty dan kondisi barangnya. Barang
                      yang tidak dipilih tidak ikut diretur.
                    </p>

                    {formError && (
                      <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                        {formError}
                      </div>
                    )}

                    <div className="mt-4 space-y-4">
                      {draft.map((item) => (
                        <div
                          key={item.order_item_id}
                          className={`rounded-2xl border p-4 transition ${
                            item.selected
                              ? "border-blue-300 bg-blue-50/40"
                              : "border-gray-100 bg-white"
                          } ${item.returnable_qty === 0 ? "opacity-60" : ""}`}
                        >
                          <div className="flex flex-col gap-3 md:flex-row md:items-center">
                            <label className="flex flex-1 items-center gap-3">
                              <input
                                type="checkbox"
                                checked={item.selected}
                                disabled={item.returnable_qty === 0}
                                onChange={() => toggleDraft(item.order_item_id)}
                                className="h-4 w-4 rounded border-gray-300 text-blue-600"
                              />
                              <span>
                                <span className="block font-medium text-gray-800">
                                  {item.product_name}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {rupiah(item.price)} · sisa bisa retur{" "}
                                  {item.returnable_qty}
                                </span>
                              </span>
                            </label>

                            <div className="flex items-center gap-2">
                              <label className="text-xs text-gray-500">
                                Qty
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={item.returnable_qty || 1}
                                value={item.qty}
                                disabled={!item.selected}
                                onChange={(e) =>
                                  updateDraft(item.order_item_id, {
                                    qty: e.target.value,
                                  })
                                }
                                className="w-20 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
                              />
                            </div>
                          </div>

                          {item.selected && (
                            <div className="mt-3 space-y-3">
                              <div className="flex flex-wrap gap-2">
                                {conditions.map((condition) => (
                                  <button
                                    key={condition}
                                    type="button"
                                    onClick={() =>
                                      updateDraft(item.order_item_id, {
                                        condition,
                                      })
                                    }
                                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                                      item.condition === condition
                                        ? "border-blue-500 bg-blue-600 text-white"
                                        : "border-gray-200 text-gray-600 hover:border-blue-300"
                                    }`}
                                  >
                                    {RETURN_CONDITION_LABEL[condition]}
                                  </button>
                                ))}
                              </div>
                              <p className="text-xs text-gray-500">
                                {RETURN_CONDITION_HINT[item.condition]}
                              </p>
                              <input
                                value={item.notes}
                                onChange={(e) =>
                                  updateDraft(item.order_item_id, {
                                    notes: e.target.value,
                                  })
                                }
                                placeholder="Catatan kondisi barang (opsional)"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Alasan Retur <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Mis. barang rusak saat diterima"
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Catatan Tambahan (opsional)
                        </label>
                        <input
                          value={formNotes}
                          onChange={(e) => setFormNotes(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t pt-4 md:flex-row md:items-center">
                      <div className="text-sm text-gray-600">
                        Nilai barang diretur:{" "}
                        <span className="text-lg font-bold text-gray-800">
                          {rupiah(draftTotal)}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={resetCreateForm}
                          className="h-11 rounded-xl border border-gray-200 px-5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                        >
                          Reset
                        </button>
                        <button
                          type="submit"
                          disabled={creating}
                          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-70"
                        >
                          {creating ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Undo2 className="h-4 w-4" />
                          )}
                          Ajukan Retur
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                    <AlertCircle className="mb-1 inline h-4 w-4" /> Semua barang
                    pada invoice ini sudah diretur.
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ===================== RIWAYAT ===================== */}
        {tab === "history" && (
          <div className="space-y-4">
            <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    goToPage(1);
                  }}
                  placeholder="Cari no. retur / invoice"
                  className={inputClass}
                />
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as ReturnStatus | "");
                    goToPage(1);
                  }}
                  className={inputClass}
                >
                  <option value="">Semua Status</option>
                  {RETURN_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {RETURN_STATUS_LABEL[status]}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    goToPage(1);
                  }}
                  className={inputClass}
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    goToPage(1);
                  }}
                  className={inputClass}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                <span>
                  {totalItems} pengajuan
                  {historyFetching && (
                    <Loader2 className="ml-2 inline h-3.5 w-3.5 animate-spin" />
                  )}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-blue-600 hover:underline"
                >
                  Reset filter
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
              {historyLoading ? (
                <div className="flex items-center justify-center py-16 text-gray-500">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Memuat riwayat...
                </div>
              ) : historyError ? (
                <div className="py-16 text-center text-sm text-red-600">
                  Gagal memuat riwayat retur.
                </div>
              ) : history.length === 0 ? (
                <div className="py-16 text-center text-sm text-gray-500">
                  Belum ada pengajuan retur.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                        <th className="px-4 py-3">No. Retur</th>
                        <th className="px-4 py-3">Invoice</th>
                        <th className="px-4 py-3">Toko</th>
                        <th className="px-4 py-3 text-right">Nilai</th>
                        <th className="px-4 py-3 text-right">Refund</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Dibuat</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((ret) => (
                        <tr
                          key={ret.id}
                          className="border-t border-gray-50 hover:bg-gray-50/60"
                        >
                          <td className="px-4 py-3 font-semibold text-gray-800">
                            {ret.return_number}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {ret.order_number}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {ret.store_name}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-700">
                            {rupiah(ret.total_amount)}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-700">
                            {ret.refund_amount === "0" ? (
                              "-"
                            ) : (
                              <span>
                                {rupiah(ret.refund_amount)}
                                {ret.refund_method_id && (
                                  <span className="ml-1 text-xs text-gray-400">
                                    ({ret.refund_method_id})
                                  </span>
                                )}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusBadgeClass(
                                ret.status
                              )}`}
                            >
                              {statusLabel(ret.status)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500">
                            {formatDateTime(ret.created_at)}
                            <span className="block text-xs text-gray-400">
                              {ret.created_by_name ?? "-"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetail(ret)}
                                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                              >
                                Detail
                              </button>
                              {canApprove && ret.status === "PENDING" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openApprove(ret)}
                                    className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                  >
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                    Setujui
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openReject(ret)}
                                    className="flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                                  >
                                    <Ban className="h-3.5 w-3.5" />
                                    Tolak
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {totalItems > 0 && (
                <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-gray-500">
                  <span>
                    Menampilkan {from}-{to} dari {totalItems}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage <= 1}
                      className="rounded-lg border border-gray-200 p-1.5 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span>
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage >= totalPages}
                      className="rounded-lg border border-gray-200 p-1.5 disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== JEJAK AUDIT ===================== */}
        {tab === "audit" && canApprove && (
          <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
            {auditLoading ? (
              <div className="flex items-center justify-center py-16 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Memuat jejak audit...
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="py-16 text-center text-sm text-gray-500">
                Belum ada aktivitas retur tercatat.
              </div>
            ) : (
              <ul className="divide-y divide-gray-50">
                {auditLogs.map((log: AuditLog) => (
                  <li key={log.id} className="flex gap-3 px-5 py-4">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                      <History className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {log.description ?? `${log.action} ${log.entity_type}`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {log.user_name ?? `User #${log.user_id}`} · {log.action} ·{" "}
                        {formatDateTime(log.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* ===================== MODAL DETAIL ===================== */}
      {detail && (
        <Modal title={`Detail ${detail.return_number}`} onClose={() => setDetail(null)}>
          <ReturnDetail ret={detail} />
        </Modal>
      )}

      {/* ===================== MODAL SETUJUI ===================== */}
      {approveTarget && (
        <Modal title={`Setujui ${approveTarget.return_number}`} onClose={closeApprove}>
          <form onSubmit={handleApprove} className="space-y-4">
            <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
              Menyetujui retur akan <strong>menyesuaikan stok</strong> sesuai
              kondisi barang dan <strong>mencatat refund</strong>. Refund tunai
              dicatat sebagai uang keluar di sesi kas kasir.
            </div>

            <div className="text-sm text-gray-600">
              Nilai barang diretur:{" "}
              <span className="font-semibold text-gray-800">
                {rupiah(approveTarget.total_amount)}
              </span>
            </div>

            {approveError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {approveError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Nominal Refund (Rp)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                max={Number(approveTarget.total_amount)}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className={inputClass}
              />
              <p className="mt-1 text-xs text-gray-500">
                Boleh sebagian atau seluruhnya. Kosongkan untuk refund penuh
                dengan mengisi 0.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Metode Refund
              </label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value)}
                className={inputClass}
              >
                <option value="">
                  Ikuti metode pembayaran invoice
                </option>
                {paymentOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} ({opt.id})
                  </option>
                ))}
                {refundMethod &&
                  !paymentOptions.some((o) => o.id === refundMethod) && (
                    <option value={refundMethod}>{refundMethod}</option>
                  )}
              </select>
              {refundMethod === "CASH" || refundMethod === "" ? (
                <p className="mt-1 text-xs text-amber-600">
                  Refund tunai dicatat sebagai REFUND di sesi kas kasir.
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Catatan (opsional)
              </label>
              <textarea
                rows={2}
                value={approveNotes}
                onChange={(e) => setApproveNotes(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeApprove}
                className="h-11 rounded-xl border border-gray-200 px-5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={approving}
                className="flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-70"
              >
                {approving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BadgeCheck className="h-4 w-4" />
                )}
                Setujui Retur
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ===================== MODAL TOLAK ===================== */}
      {rejectTarget && (
        <Modal title={`Tolak ${rejectTarget.return_number}`} onClose={closeReject}>
          <form onSubmit={handleReject} className="space-y-4">
            {rejectError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {rejectError}
              </div>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Alasan Penolakan <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Mis. barang tidak sesuai klaim"
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeReject}
                className="h-11 rounded-xl border border-gray-200 px-5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={rejecting}
                className="flex h-11 items-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white shadow-lg shadow-red-200 hover:bg-red-700 disabled:opacity-70"
              >
                {rejecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                Tolak Retur
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardLayout>
  );
}

// ===================== SUB COMPONENTS =====================

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ReturnDetail({ ret }: { ret: SalesReturn }) {
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap gap-2">
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusBadgeClass(
            ret.status
          )}`}
        >
          {statusLabel(ret.status)}
        </span>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-600">
          {ret.order_number}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-gray-600">
        <div>
          <dt className="text-xs text-gray-400">Toko</dt>
          <dd className="font-medium text-gray-800">{ret.store_name}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">Dibuat oleh</dt>
          <dd className="font-medium text-gray-800">
            {ret.created_by_name ?? "-"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">Nilai Barang</dt>
          <dd className="font-medium text-gray-800">
            {rupiah(ret.total_amount)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">Refund</dt>
          <dd className="font-medium text-gray-800">
            {rupiah(ret.refund_amount)}{" "}
            {ret.refund_method_id ? `(${ret.refund_method_id})` : ""}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-gray-400">Alasan</dt>
          <dd className="text-gray-800">{ret.reason}</dd>
        </div>
        {ret.notes && (
          <div className="col-span-2">
            <dt className="text-xs text-gray-400">Catatan</dt>
            <dd className="text-gray-800">{ret.notes}</dd>
          </div>
        )}
        {ret.rejection_reason && (
          <div className="col-span-2">
            <dt className="text-xs text-gray-400">Alasan Penolakan</dt>
            <dd className="text-red-600">{ret.rejection_reason}</dd>
          </div>
        )}
      </dl>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
          Barang
        </p>
        <ul className="space-y-2">
          {ret.items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2"
            >
              <div>
                <p className="font-medium text-gray-800">{item.product_name}</p>
                <p className="text-xs text-gray-500">
                  {item.qty} × {rupiah(item.price)}
                  {item.notes ? ` · ${item.notes}` : ""}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${conditionBadgeClass(
                  item.condition
                )}`}
              >
                {conditionLabel(item.condition)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {ret.cash_refund && (
        <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          Refund tunai {rupiah(ret.cash_refund.amount)} tercatat di sesi kas #
          {ret.cash_refund.session_id}.
        </div>
      )}

      <div className="text-xs text-gray-400">
        Dibuat {formatDateTime(ret.created_at)}
        {ret.approved_by_name
          ? ` · Diproses ${ret.approved_by_name} pada ${formatDateTime(
              ret.approved_at
            )}`
          : ""}
      </div>
    </div>
  );
}
