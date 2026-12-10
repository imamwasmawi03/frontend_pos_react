import {
  ArrowRight,
  Send,
  PackageCheck,
  Ban,
  Loader2,
  Inbox,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import {
  formatDateTime,
  type StatusFilter,
  type StockTransferCtx,
} from "../../hooks/stock_transfer_hook";
import type { StockTransfer } from "../../types/dto_stock_transfer";
import StatusBadge from "./StatusBadge";
import Pager from "../stock/Pager";
import LoadingState from "../stock/LoadingState";
import ErrorState from "../stock/ErrorState";
import EmptyState from "../stock/EmptyState";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "PENDING", label: "Menunggu" },
  { value: "IN_TRANSIT", label: "Dikirim" },
  { value: "RECEIVED", label: "Diterima" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

function DocumentCard({
  transfer,
  sending,
  onSend,
  onReceive,
  onCancel,
}: {
  transfer: StockTransfer;
  sending: boolean;
  onSend: () => void;
  onReceive: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-gray-800">
            {transfer.reference_number}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            {formatDateTime(transfer.created_at)}
          </p>
        </div>
        <StatusBadge status={transfer.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-gray-700">
        <span className="rounded-lg bg-gray-100 px-2.5 py-1 font-medium">
          {transfer.from_store_name}
        </span>
        <ArrowRight className="h-4 w-4 text-gray-400" />
        <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-medium text-blue-700">
          {transfer.to_store_name}
        </span>
      </div>

      <div className="mt-3 space-y-1">
        {transfer.items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span className="text-gray-700">
              {item.product_name || `Produk #${item.product_id}`}
              {item.sku ? (
                <span className="ml-1 text-xs text-gray-400">{item.sku}</span>
              ) : null}
            </span>
            <span className="shrink-0 font-medium text-gray-800">
              {item.received_quantity > 0
                ? `${item.received_quantity} / ${item.quantity}`
                : item.quantity}
            </span>
          </div>
        ))}
      </div>

      {transfer.notes && (
        <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
          {transfer.notes}
        </p>
      )}

      {transfer.status === "PENDING" && (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onSend}
            disabled={sending}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Kirim
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <Ban className="h-4 w-4" />
            Batal
          </button>
        </div>
      )}

      {transfer.status === "IN_TRANSIT" && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onReceive}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <PackageCheck className="h-4 w-4" />
            Terima Barang
          </button>
        </div>
      )}
    </div>
  );
}

export default function TransferListTab({ s }: { s: StockTransferCtx }) {
  const {
    transfers,
    loading,
    fetching,
    error,
    refetch,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    totalPages,
    totalItems,
    from,
    to,
    goToPage,
    sending,
    submitSend,
    openReceive,
    setCancelTarget,
  } = s;

  const [sendingId, setSendingId] = useState<number | null>(null);

  const handleSend = async (transfer: StockTransfer) => {
    setSendingId(transfer.id);
    await submitSend(transfer);
    setSendingId(null);
  };

  return (
    <div>
      <div className="flex flex-col gap-3 p-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={
                statusFilter === f.value
                  ? "whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-blue-600 shadow-sm"
                  : "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:text-gray-800"
              }
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor dokumen..."
            className="w-full rounded-xl border border-gray-300 px-4 py-2 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 sm:w-56"
          />
          <button
            type="button"
            onClick={() => refetch()}
            aria-label="Muat ulang"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-300 text-gray-500 transition hover:bg-gray-50 hover:text-gray-700"
          >
            <RefreshCw
              className={`h-4 w-4 ${fetching ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState text="Memuat dokumen transfer..." />
      ) : error ? (
        <ErrorState onRetry={() => refetch()} />
      ) : transfers.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Belum ada dokumen transfer"
          text="Buat dokumen transfer stok pada tab Buat Transfer."
        />
      ) : (
        <>
          <div className="space-y-3 px-6">
            {transfers.map((transfer) => (
              <DocumentCard
                key={transfer.id}
                transfer={transfer}
                sending={sending && sendingId === transfer.id}
                onSend={() => handleSend(transfer)}
                onReceive={() => openReceive(transfer)}
                onCancel={() => setCancelTarget(transfer)}
              />
            ))}
          </div>

          <Pager
            from={from}
            to={to}
            total={totalItems}
            page={currentPage}
            totalPages={totalPages}
            onPage={goToPage}
            label="dokumen"
          />
        </>
      )}
    </div>
  );
}

/** Dialog penerimaan: setiap item bisa diterima sebagian. */
export function ReceiveDialog({ s }: { s: StockTransferCtx }) {
  const {
    receiveTarget,
    receiveQty,
    patchReceiveQty,
    submitReceive,
    receiving,
    closeReceive,
    receiveOutstanding,
  } = s;

  if (!receiveTarget) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <form
        onSubmit={submitReceive}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 className="text-lg font-semibold text-gray-800">
          Terima Barang
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {receiveTarget.reference_number} — dari{" "}
          <span className="font-medium">{receiveTarget.from_store_name}</span>
        </p>

        <div className="mt-4 space-y-3">
          {receiveTarget.items.map((item) => {
            const remaining = item.quantity - item.received_quantity;
            return (
              <div key={item.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-700">
                    {item.product_name || `Produk #${item.product_id}`}
                  </span>
                  <span className="text-xs text-gray-500">
                    dikirim {item.quantity}
                  </span>
                </div>
                <input
                  type="number"
                  min={0}
                  max={remaining}
                  step={1}
                  inputMode="numeric"
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  value={receiveQty[item.product_id] ?? ""}
                  onChange={(e) =>
                    patchReceiveQty(item.product_id, e.target.value)
                  }
                />
              </div>
            );
          })}
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
          <AlertCircle className="h-4 w-4" />
          {receiveOutstanding(receiveTarget)} unit belum diterima. Isi 0 bila
          barang rusak atau hilang.
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={closeReceive}
            className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={receiving}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {receiving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PackageCheck className="h-4 w-4" />
            )}
            Terima
          </button>
        </div>
      </form>
    </div>
  );
}

/** Dialog konfirmasi pembatalan dokumen yang masih menunggu dikirim. */
export function CancelDialog({ s }: { s: StockTransferCtx }) {
  const { cancelTarget, setCancelTarget, submitCancel, cancelling } = s;

  if (!cancelTarget) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <form
        onSubmit={submitCancel}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 className="text-lg font-semibold text-gray-800">
          Batalkan Dokumen?
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Dokumen{" "}
          <span className="font-semibold">
            {cancelTarget.reference_number}
          </span>{" "}
          akan dibatalkan. Stok tidak berubah karena belum dikirim.
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setCancelTarget(null)}
            className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Kembali
          </button>
          <button
            type="submit"
            disabled={cancelling}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {cancelling ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Ban className="h-4 w-4" />
            )}
            Ya, Batalkan
          </button>
        </div>
      </form>
    </div>
  );
}