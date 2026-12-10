import { Loader2, Package, Search } from "lucide-react";
import { resolveImageUrl } from "../../utils/imageUrl";
import type { StockCtx } from "./types";
import StockBadge from "./StockBadge";
import Pager from "./Pager";
import LoadingState from "./LoadingState";
import ErrorState from "./ErrorState";
import EmptyState from "./EmptyState";

export default function MinStockTab({ s }: { s: StockCtx }) {
  const {
    minRows,
    minQuery,
    handleMinSearch,
    minDraft,
    setMinDraft,
    handleSaveMin,
    savingMinId,
    minTotalItems,
    minTotalPages,
    minCurrentPage,
    minFrom,
    minTo,
    goToMinPage,
    minLoading,
    minFetching,
    minError,
    refetchMin,
    storeId,
  } = s;

  return (
    <div>
      <div className="flex flex-col gap-3 px-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500">
          Atur batas stok per produk. Stok di bawah atau sama dengan batas ditandai
          <span className="font-semibold text-amber-600"> Menipis</span>.
        </p>

        <div className="relative sm:w-64">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={minQuery}
            onChange={(e) => handleMinSearch(e.target.value)}
            placeholder="Cari produk"
            className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
      </div>

      {minLoading && <LoadingState text="Memuat data stok..." />}
      {minError && !minLoading && <ErrorState onRetry={() => refetchMin()} />}

      {!minLoading && !minError && minRows.length === 0 && (
        <EmptyState
          icon={Package}
          title="Belum ada stok"
          text="Tambah stok produk lewat tab Tambah Stok."
        />
      )}

      {!minError && minRows.length > 0 && (
        <div className={`overflow-x-auto ${minFetching ? "opacity-60 transition" : ""}`}>
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Stok</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Minimum</th>
                <th className="px-6 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {minRows.map((row) => {
                const draft = minDraft[row.id] ?? String(row.min_stock);
                const dirty = draft !== String(row.min_stock);
                const saving = savingMinId === row.id;

                return (
                  <tr key={row.id} className="transition hover:bg-blue-50/40">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                          {row.image_url ? (
                            <img
                              src={resolveImageUrl(row.image_url) ?? ""}
                              alt={row.product_name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package className="h-5 w-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800">{row.product_name}</p>
                          <p className="text-xs text-gray-400">
                            {row.sku || "-"}
                            {storeId === null && ` · Toko #${row.store_id}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-semibold text-gray-800">{row.stock}</td>
                    <td className="px-4 py-4">
                      <StockBadge stock={row.stock} min={row.min_stock} />
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="number"
                        min={0}
                        value={draft}
                        onChange={(e) => setMinDraft(row.id, e.target.value)}
                        aria-label={`Stok minimum ${row.product_name}`}
                        className="w-24 rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                      />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        disabled={!dirty || saving}
                        onClick={() => handleSaveMin(row)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Simpan
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pager
        from={minFrom}
        to={minTo}
        total={minTotalItems}
        page={minCurrentPage}
        totalPages={minTotalPages}
        onPage={goToMinPage}
        label="produk"
      />
    </div>
  );
}