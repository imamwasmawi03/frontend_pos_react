import { ArrowRight, BarChart3 } from "lucide-react";
import { Link } from "react-router";
import {
  formatCompactRupiah,
  formatPercent,
} from "../../hooks/dashboard_hook";
import type { StorePerformance } from "../../types/dto_dashboard";

interface StorePerformanceCardProps {
  stores: StorePerformance[];
  loading: boolean;
  /** `null` = semua toko. */
  storeId: number | null;
  periodLabel: string;
}

/**
 * Ringkasan performa toko untuk beranda. Versi ringkas dari tabel
 * "Performa Toko" yang tetap ditampilkan penuh di bawah.
 */
export default function StorePerformanceCard({
  stores,
  loading,
  storeId,
  periodLabel,
}: StorePerformanceCardProps) {
  const rows = stores.slice(0, 5);
  const totalSales = stores.reduce(
    (sum, store) => sum + (Number(store.total_sales) || 0),
    0,
  );

  return (
    <div className="flex h-full flex-col rounded-2xl border border-gray-200/70 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight text-gray-800">
              Performa Toko
            </h2>
            <p className="text-sm text-gray-500">
              {storeId === null ? "Semua cabang" : `Toko #${storeId}`} ·{" "}
              {periodLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!loading && stores.length > 0 && (
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-100 tabular-nums">
              {stores.length} cabang
            </span>
          )}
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

      {!loading && rows.length === 0 && (
        <div className="mt-5 rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-400">
          Belum ada penjualan pada periode ini.
        </div>
      )}

      {!loading && rows.length > 0 && (
        <ul className="mt-3 divide-y divide-gray-100">
          {rows.map((store) => (
            <li
              key={store.store_id}
              className="flex items-center gap-3 px-2 py-3.5 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-gray-50/80"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-blue-50 text-sm font-bold text-blue-600 ring-1 ring-inset ring-blue-100">
                {store.store_name.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-semibold text-gray-800">
                    {store.store_name}
                  </p>
                  <p className="shrink-0 text-sm font-semibold text-gray-900 tabular-nums">
                    {formatCompactRupiah(store.total_sales)}
                  </p>
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                      style={{
                        width: `${Math.min(100, Math.max(2, store.percentage))}%`,
                      }}
                    />
                  </div>
                  <p className="min-w-0 truncate text-xs text-gray-400 tabular-nums">
                    {store.total_orders} order ·{" "}
                    {formatPercent(store.percentage)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-3">
        <Link
          to="/store"
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-blue-600 transition hover:text-blue-700"
        >
          Lihat semua toko
          <ArrowRight className="h-4 w-4" />
        </Link>
        {!loading && stores.length > 0 && (
          <span className="text-xs text-gray-400 tabular-nums">
            Total {formatCompactRupiah(totalSales)}
          </span>
        )}
      </div>
    </div>
  );
}
