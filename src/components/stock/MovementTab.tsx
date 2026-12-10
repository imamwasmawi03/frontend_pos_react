import { History, Package } from "lucide-react";
import { formatDateTime, type MovementFilter } from "../../hooks/stock_hook";
import type { StockCtx } from "./types";
import MovementBadge from "./MovementBadge";
import Pager from "./Pager";
import LoadingState from "./LoadingState";
import ErrorState from "./ErrorState";
import EmptyState from "./EmptyState";

const MOVE_FILTERS: { value: MovementFilter; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "IN", label: "Masuk" },
  { value: "OUT", label: "Keluar" },
  { value: "ADJUST", label: "Penyesuaian" },
];

export default function MovementTab({ s }: { s: StockCtx }) {
  const {
    movements,
    moveType,
    handleMoveType,
    moveProduct,
    handleMoveProduct,
    moveTotalItems,
    moveTotalPages,
    moveCurrentPage,
    moveFrom,
    moveTo,
    goToMovePage,
    moveLoading,
    moveFetching,
    moveError,
    refetchMovements,
    stockProductOptions,
    productName,
  } = s;

  return (
    <div>
      <div className="flex flex-col gap-3 px-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1 sm:w-80">
          {MOVE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => handleMoveType(f.value)}
              className={
                moveType === f.value
                  ? "rounded-lg bg-white py-2 text-xs font-semibold text-blue-600 shadow-sm"
                  : "rounded-lg py-2 text-xs font-medium text-gray-500 transition hover:text-gray-800"
              }
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Package className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <select
            value={moveProduct}
            onChange={(e) => handleMoveProduct(e.target.value)}
            aria-label="Filter produk"
            className="w-full appearance-none rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            <option value="">Semua produk</option>
            {stockProductOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {moveLoading && <LoadingState text="Memuat riwayat stok..." />}
      {moveError && !moveLoading && <ErrorState onRetry={() => refetchMovements()} />}

      {!moveLoading && !moveError && movements.length === 0 && (
        <EmptyState
          icon={History}
          title="Belum ada pergerakan"
          text="Coba ubah filter jenis atau produk."
        />
      )}

      {!moveError && movements.length > 0 && (
        <div className={`overflow-x-auto ${moveFetching ? "opacity-60 transition" : ""}`}>
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Waktu</th>
                <th className="px-4 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Jenis</th>
                <th className="px-4 py-3 text-right font-semibold">Jumlah</th>
                <th className="px-4 py-3 font-semibold">Referensi</th>
                <th className="px-4 py-3 font-semibold">Catatan</th>
                <th className="px-6 py-3 font-semibold">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {movements.map((m) => {
                const negative = m.movement_type === "OUT" || m.quantity < 0;
                const qtyText =
                  m.movement_type === "OUT"
                    ? `-${m.quantity}`
                    : m.quantity > 0
                      ? `+${m.quantity}`
                      : String(m.quantity);

                return (
                  <tr key={m.id} className="transition hover:bg-blue-50/40">
                    <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                      {formatDateTime(m.created_at)}
                    </td>
                    <td className="px-4 py-4 font-semibold text-gray-800">
                      {productName(m.product_id)}
                    </td>
                    <td className="px-4 py-4">
                      <MovementBadge type={m.movement_type} />
                    </td>
                    <td
                      className={
                        negative
                          ? "px-4 py-4 text-right font-semibold text-red-600"
                          : "px-4 py-4 text-right font-semibold text-blue-600"
                      }
                    >
                      {qtyText}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                        {m.reference_type}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-gray-500">{m.notes || "-"}</td>
                    <td className="px-6 py-4 text-gray-600">User #{m.created_by}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pager
        from={moveFrom}
        to={moveTo}
        total={moveTotalItems}
        page={moveCurrentPage}
        totalPages={moveTotalPages}
        onPage={goToMovePage}
        label="pergerakan"
      />
    </div>
  );
}