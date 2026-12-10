import { AlertTriangle, CheckCircle2, Package, RefreshCw, ArrowRight } from "lucide-react";
import { Link } from "react-router";
import type { Stock } from "../../types/dto_stock";
import StockBadge from "../stock/StockBadge";

interface StockAlertCardProps {
  rows: Stock[];
  /** Total produk bermasalah (bisa lebih banyak dari `rows`). */
  total: number;
  loading: boolean;
  fetching: boolean;
  error: boolean;
  /** Tampilkan nama toko (saat melihat semua toko). */
  showStore: boolean;
  storeNameById: Map<number, string>;
  onRetry: () => void;
}

/** Rasio stok terhadap batas minimum (0–100%) untuk bar indikator. */
function stockRatio(stock: number, min: number): number {
  if (min <= 0) return stock > 0 ? 100 : 0;
  return Math.min(100, Math.max(0, Math.round((stock / min) * 100)));
}

export default function StockAlertCard({
  rows,
  total,
  loading,
  fetching,
  error,
  showStore,
  storeNameById,
  onRetry,
}: StockAlertCardProps) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-gray-200/70 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight text-gray-800">Stok Menipis</h2>
            <p className="text-sm text-gray-500">
              Produk dengan stok sama atau di bawah batas minimum.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!loading && !error && total > 0 && (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-100 tabular-nums">
              {total} produk
            </span>
          )}
          <button
            type="button"
            onClick={onRetry}
            aria-label="Muat ulang stok menipis"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <RefreshCw className={`h-4 w-4 ${fetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {loading && (
        <div className="mt-5 space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-lg bg-gray-100" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 animate-pulse rounded-full bg-gray-100" />
                <div className="h-1.5 w-2/3 animate-pulse rounded-full bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>Gagal memuat data stok.</span>
          <button
            type="button"
            onClick={onRetry}
            className="font-semibold underline underline-offset-2"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Semua stok aman. Tidak ada produk yang perlu restock.
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <ul
          className={`mt-3 divide-y divide-gray-100 ${
            fetching ? "opacity-60 transition" : ""
          }`}
        >
          {rows.map((row) => {
            const ratio = stockRatio(row.stock, row.min_stock);
            const empty = row.stock === 0;
            const storeLabel =
              storeNameById.get(row.store_id) ?? `Toko #${row.store_id}`;

            return (
              <li
                key={row.id}
                className="flex items-center gap-3 px-2 py-3.5 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-gray-50/80"
              >
                <div
                  className={
                    empty
                      ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500 ring-1 ring-inset ring-red-100"
                      : "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100"
                  }
                >
                  <Package className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-semibold text-gray-800">
                      {row.product_name || `Produk #${row.product_id}`}
                    </p>
                    <p className="shrink-0 text-sm font-semibold text-gray-900 tabular-nums">
                      {row.stock}
                      <span className="text-xs font-normal text-gray-400">
                        {" "}
                        / {row.min_stock}
                      </span>
                    </p>
                  </div>

                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={
                          empty
                            ? "h-full rounded-full bg-red-500"
                            : "h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
                        }
                        style={{ width: `${Math.max(ratio, 4)}%` }}
                      />
                    </div>
                    <p className="min-w-0 max-w-[55%] truncate text-right text-xs text-gray-400">
                      {row.sku || "-"}
                      {showStore && ` · ${storeLabel}`}
                    </p>
                  </div>
                </div>

                <div className="hidden shrink-0 sm:block">
                  <StockBadge stock={row.stock} min={row.min_stock} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && rows.length > 0 && (
        <Link
          to="/stock"
          className="mt-auto inline-flex items-center gap-1.5 rounded-lg pt-3 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
        >
          Kelola stok
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
