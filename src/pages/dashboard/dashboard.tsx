import {
  // Eye,
  // Pencil,
  // Trash2,
  Wallet,
  ShoppingBag,
  ReceiptText,
  Store,
  MapPin,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import DashboardLayout from "../layout/layout";
import SuperAdminDashboard from "../super-admin/SuperAdminDashboard";
import { useSession } from "../../context/SessionContext";
import { useDashboard, formatRupiah, formatPercent } from "../../hooks/dashboard_hook";
import StatCard from "../../components/dashboard/StatCard";
import StockAlertCard from "../../components/dashboard/StockAlertCard";
import StorePerformanceCard from "../../components/dashboard/StorePerformanceCard";
import WhatsAppOrderCard from "../../components/dashboard/WhatsAppOrderCard";
import type { LucideIcon } from "lucide-react";
// import { getCookie } from "../../utils/Cookies";
// import { useSession } from "../../context/SessionContext";

// Ikon per kartu statistik (data angka berasal dari API).
const statMeta: Record<string, { icon: LucideIcon; featured?: boolean }> = {
  sales: { icon: Wallet, featured: true },
  orders: { icon: ReceiptText },
  products: { icon: ShoppingBag },
  stores: { icon: Store },
};

const periods: { key: "7" | "30" | "90"; label: string }[] = [
  { key: "7", label: "7 Hari" },
  { key: "30", label: "30 Hari" },
  { key: "90", label: "90 Hari" },
];

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e5e7eb",
  boxShadow: "0 12px 28px rgba(15,23,42,0.10)",
  fontSize: 12,
  padding: "8px 12px",
};

export default function Dashboard() {
  // SUPER_ADMIN melihat beranda platform, bukan beranda penjualan toko.
  const { isSuperAdmin } = useSession();
  return isSuperAdmin ? <SuperAdminDashboard /> : <OwnerDashboard />;
}

function OwnerDashboard() {
  // const { userId,email,role } = useSession();
  const {
    storeId,
    periodKey,
    setPeriodKey,
    periodLabel,
    stats,
    allStoresSalesMillion,
    salesData,
    storeData,
    stores,
    isLoading,
    isError,
    lowStock,
    lowStockTotal,
    lowStockLoading,
    lowStockFetching,
    lowStockError,
    refetchLowStock,
    storeNameById,
  } = useDashboard();

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Beranda</h1>
          <p className="text-sm text-gray-500">
            {storeId === null
              ? "Ringkasan penjualan semua toko 👋"
              : `Ringkasan penjualan toko #${storeId} 👋`}
          </p>
          <p className="text-sm text-gray-500">
            Data dihitung dari order lunas (PAID) yang tidak dibatalkan.
          </p>
        </div>
      </div>

      {isError && (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          Gagal memuat data dashboard. Coba muat ulang halaman.
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ key, label, value, change, featured }) => {
          const meta = statMeta[key] ?? { icon: Store };
          return (
            <StatCard
              key={key}
              label={label}
              value={value}
              change={change}
              icon={meta.icon}
              featured={featured}
              loading={isLoading}
              sparkline={
                key === "sales" ? salesData.map((point) => point.sales) : undefined
              }
            />
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Area chart */}
        <div className="rounded-2xl border border-gray-200/70 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">
                Tren Penjualan Harian
              </h2>
              <p className="text-sm text-gray-500">
                {storeId === null ? "Semua toko" : `Toko #${storeId}`} · {periodLabel} terakhir ·
                total semua toko {allStoresSalesMillion.toFixed(1).replace(".", ",")} jt Rp
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-gray-100/80 p-1 ring-1 ring-inset ring-gray-200/60">
              {periods.map((p) => (
                <button
                  key={p.key}
                  onClick={() => setPeriodKey(p.key)}
                  className={
                    periodKey === p.key
                      ? "rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-600 shadow-sm ring-1 ring-inset ring-gray-200/60"
                      : "rounded-lg px-3.5 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#6b7280", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#6b7280", fontSize: 12 }} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelFormatter={(_label, payload) =>
                    (payload?.[0]?.payload as { date?: string } | undefined)?.date ?? String(_label)
                  }
                  formatter={(value) => [`${Number(value).toFixed(2).replace(".", ",")} jt Rp`, "Penjualan"]}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#2563eb"
                  strokeWidth={3}
                  fill="url(#salesGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut chart */}
        <div className="flex flex-col rounded-2xl border border-gray-200/70 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold leading-tight text-gray-800">
              Penjualan per Toko
            </h2>
            <p className="text-sm text-gray-500">Kontribusi tiap cabang (%)</p>
          </div>

          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={storeData}
                  dataKey="value"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  cornerRadius={8}
                  stroke="none"
                >
                  {storeData.map((s) => (
                    <Cell key={s.name} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value, name) => [`${formatPercent(Number(value))}`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="mt-3 space-y-2">
            {storeData.map((s) => (
              <li
                key={s.name}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2 text-sm transition hover:border-blue-100 hover:bg-blue-50/50"
              >
                <span className="flex min-w-0 items-center gap-2 text-gray-600">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate">{s.name}</span>
                </span>
                <span className="shrink-0 font-semibold text-gray-800 tabular-nums">
                  {formatPercent(s.value)}
                </span>
              </li>
            ))}
            {storeData.length === 0 && (
              <li className="rounded-xl bg-gray-50 px-3 py-6 text-center text-sm text-gray-400">
                Belum ada penjualan pada periode ini.
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Stok menipis, Order WhatsApp & Performa Toko (3 kolom, tinggi sama) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <StockAlertCard
          rows={lowStock}
          total={lowStockTotal}
          loading={lowStockLoading}
          fetching={lowStockFetching}
          error={lowStockError}
          showStore={storeId === null}
          storeNameById={storeNameById}
          onRetry={() => refetchLowStock()}
        />
        <WhatsAppOrderCard storeId={storeId} />
        <StorePerformanceCard
          stores={stores}
          loading={isLoading}
          storeId={storeId}
          periodLabel={periodLabel}
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        <div className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold leading-tight text-gray-800">Performa Toko</h2>
            <p className="text-sm text-gray-500">Pantau semua cabang dalam satu tempat</p>
          </div>
          {!isLoading && stores.length > 0 && (
            <span className="w-fit rounded-full bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-500 ring-1 ring-inset ring-gray-200/70 tabular-nums">
              {stores.length} cabang
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-y border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Toko</th>
                <th className="px-6 py-3 font-semibold">Manajer</th>
                <th className="px-6 py-3 text-right font-semibold">Pesanan</th>
                <th className="px-6 py-3 text-right font-semibold">Produk Terjual</th>
                <th className="px-6 py-3 text-right font-semibold">Penjualan</th>
                <th className="px-6 py-3 font-semibold">Kontribusi</th>
                <th className="whitespace-nowrap px-6 py-3 text-right font-semibold">Rata-rata / Order</th>
                {/* <th className="px-6 py-3 text-right font-semibold">Aksi</th> */}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stores.map((s) => (
                <tr key={s.store_id} className="group transition-colors hover:bg-blue-50/40">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 font-bold text-blue-600 ring-1 ring-inset ring-blue-100">
                        {s.store_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-800">{s.store_name}</p>
                        <p className="flex items-center gap-1 truncate text-xs text-gray-400">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {s.address}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                      {s.manager ?? "-"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-gray-600 tabular-nums">
                    {s.total_orders.toLocaleString("id-ID")}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-gray-600 tabular-nums">
                    {s.products_sold.toLocaleString("id-ID")}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right font-semibold text-gray-900 tabular-nums">
                    {formatRupiah(s.total_sales)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                          style={{ width: `${Math.min(100, s.percentage)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-gray-600 tabular-nums">
                        {formatPercent(s.percentage)}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-gray-600 tabular-nums">
                    {formatRupiah(s.average_order_value)}
                  </td>
                  {/* <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                        aria-label={`Lihat ${s.store_name}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                        aria-label={`Ubah ${s.store_name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                        aria-label={`Hapus ${s.store_name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td> */}
                </tr>
              ))}
              {isLoading && stores.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-gray-400">
                    Memuat data toko...
                  </td>
                </tr>
              )}
              {!isLoading && stores.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-gray-400">
                    Belum ada data toko.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
