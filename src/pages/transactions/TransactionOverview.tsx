import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  Clock,
  Loader2,
  ReceiptText,
  RefreshCw,
  Store,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import DashboardLayout from "../layout/layout";
import StatCard from "../../components/dashboard/StatCard";
import { useGetTransactionOverviewQuery } from "../../features/super_admin/superAdminApi";
import { formatChange, formatRupiah } from "../../hooks/dashboard_hook";
import { formatDate } from "../../utils/formatDate";

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e5e7eb",
  boxShadow: "0 12px 28px rgba(15,23,42,0.10)",
  fontSize: 12,
  padding: "8px 12px",
};

function timeLabel(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function dayLabel(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

function statusBadge(status: string) {
  const value = status.toUpperCase();
  if (value === "CANCELLED") return "bg-red-50 text-red-600 ring-red-100";
  if (value === "COMPLETED") return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  return "bg-blue-50 text-blue-600 ring-blue-100";
}

/** Ringkasan transaksi global seluruh toko — SUPER_ADMIN. */
export default function TransactionOverview() {
  const { data, isLoading, isFetching, isError, refetch } =
    useGetTransactionOverviewQuery();
  const overview = data?.data ?? null;

  const cards = [
    {
      key: "transactions",
      label: "Total Transaksi",
      value: overview
        ? overview.total_transactions.toLocaleString("id-ID")
        : "-",
      icon: ReceiptText,
      featured: true,
    },
    {
      key: "revenue",
      label: "Pendapatan Lunas",
      value: overview ? formatRupiah(overview.total_revenue) : "-",
      icon: Wallet,
      featured: false,
    },
    {
      key: "products",
      label: "Produk Terjual",
      value: overview
        ? overview.products_sold.toLocaleString("id-ID")
        : "-",
      icon: ArrowUpRight,
      featured: false,
    },
    {
      key: "average",
      label: "Rata-rata / Transaksi",
      value: overview ? formatRupiah(overview.average_order_value) : "-",
      icon: ReceiptText,
      featured: false,
    },
    {
      key: "active_stores",
      label: "Toko Transaksi",
      value: overview
        ? overview.active_stores.toLocaleString("id-ID")
        : "-",
      icon: Store,
      featured: false,
    },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Ringkasan Transaksi
          </h1>
          <p className="text-sm text-gray-500">
            Transaksi global seluruh toko: pendapatan, tren 7 hari, dan
            kontribusi per toko.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Muat ulang
        </button>
      </div>

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat ringkasan transaksi. Coba muat ulang.
        </div>
      )}

      {isLoading && !overview ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memuat ringkasan transaksi...
        </div>
      ) : (
        overview && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {cards.map((card) => (
                <StatCard
                  key={card.key}
                  label={card.label}
                  value={card.value}
                  change={formatChange(null)}
                  icon={card.icon}
                  featured={card.featured}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  Lunas
                </p>
                <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
                  {overview.paid_transactions.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                  Belum Lunas
                </p>
                <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
                  {overview.pending_transactions.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-red-500">
                  Dibatalkan
                </p>
                <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
                  {overview.cancelled_transactions.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Hari Ini
                </p>
                <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
                  {overview.today_transactions.toLocaleString("id-ID")}
                </p>
                <p className="text-xs text-gray-500">
                  {formatRupiah(overview.today_revenue)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm xl:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-semibold text-gray-800">
                    Tren 7 Hari Terakhir
                  </h2>
                  <span className="text-xs text-gray-400">WIB</span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.daily_trend}>
                      <defs>
                        <linearGradient
                          id="txRevenue"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={dayLabel}
                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(value: number) =>
                          value >= 1_000_000
                            ? `${(value / 1_000_000).toFixed(1)}jt`
                            : value >= 1_000
                              ? `${Math.round(value / 1_000)}rb`
                              : String(value)
                        }
                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                        axisLine={false}
                        tickLine={false}
                        width={48}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value, name) =>
                          name === "revenue"
                            ? [formatRupiah(Number(value)), "Pendapatan"]
                            : [Number(value).toLocaleString("id-ID"), "Transaksi"]
                        }
                        labelFormatter={(label) => dayLabel(String(label))}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#2563eb"
                        strokeWidth={2}
                        fill="url(#txRevenue)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm">
                <h2 className="mb-4 font-semibold text-gray-800">
                  Pendapatan per Toko
                </h2>
                <div className="space-y-3">
                  {overview.store_totals.slice(0, 6).map((store) => (
                    <div key={store.store_id}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-medium text-gray-700">
                          {store.store_name || `Toko #${store.store_id}`}
                        </span>
                        <span className="shrink-0 font-semibold text-gray-900 tabular-nums">
                          {formatRupiah(store.revenue)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        {store.transactions.toLocaleString("id-ID")} transaksi
                      </p>
                    </div>
                  ))}
                  {overview.store_totals.length === 0 && (
                    <p className="py-6 text-center text-sm text-gray-400">
                      Belum ada transaksi lunas.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
                <h2 className="font-semibold text-gray-800">
                  Transaksi Terbaru
                </h2>
                <Clock className="h-4 w-4 text-gray-400" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">No. Pesanan</th>
                      <th className="px-5 py-3 font-semibold">Toko</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Pembayaran</th>
                      <th className="px-5 py-3 text-right font-semibold">
                        Total
                      </th>
                      <th className="px-5 py-3 font-semibold">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {overview.recent_transactions.map((trx) => (
                      <tr key={trx.id} className="hover:bg-blue-50/40">
                        <td className="px-5 py-3 font-mono text-xs text-gray-600">
                          {trx.order_number}
                        </td>
                        <td className="px-5 py-3 text-gray-700">
                          {trx.store_name || `Toko #${trx.store_id}`}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusBadge(
                              trx.status,
                            )}`}
                          >
                            {trx.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-gray-500">
                          {trx.payment_status}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-gray-900 tabular-nums">
                          {formatRupiah(trx.total)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-gray-500">
                          {timeLabel(trx.created_at)}
                        </td>
                      </tr>
                    ))}
                    {overview.recent_transactions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-5 py-12 text-center">
                          <Ban className="mx-auto h-9 w-9 text-gray-300" />
                          <p className="mt-2 text-sm text-gray-500">
                            Belum ada transaksi di platform.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-gray-100 px-5 py-2 text-right text-[11px] text-gray-400">
                Terakhir diperbarui: {formatDate(new Date().toISOString())}
              </div>
            </div>
          </>
        )
      )}
    </DashboardLayout>
  );
}
