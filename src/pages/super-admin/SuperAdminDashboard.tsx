import {
  ArrowUpRight,
  Clock,
  Crown,
  Loader2,
  Store,
  Users,
  Wallet,
  AlertTriangle,
  MailWarning,
} from "lucide-react";
import { Link } from "react-router";
import DashboardLayout from "../layout/layout";
import StatCard from "../../components/dashboard/StatCard";
import { formatChange, formatRupiah } from "../../hooks/dashboard_hook";
import { useGetSummaryQuery } from "../../features/super_admin/superAdminApi";
import { formatDate } from "../../utils/formatDate";

function statusBadge(status: string) {
  const value = status.toUpperCase();
  if (value === "ACTIVE") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  }
  if (value === "PENDING") {
    return "bg-amber-50 text-amber-700 ring-amber-100";
  }
  return "bg-gray-100 text-gray-600 ring-gray-200";
}

/**
 * Beranda khusus SUPER_ADMIN.
 *
 * Menampilkan kondisi platform secara keseluruhan (pendaftar, toko, dan
 * langganan), bukan data operasional toko.
 */
export default function SuperAdminDashboard() {
  const { data, isLoading, isError } = useGetSummaryQuery();
  const summary = data?.data ?? null;

  const cards = [
    {
      key: "registrants",
      label: "Total Pendaftar",
      value: summary ? summary.total_registrants.toLocaleString("id-ID") : "-",
      icon: Users,
      featured: true,
    },
    {
      key: "pending",
      label: "Menunggu Verifikasi",
      value: summary ? summary.pending_registrants.toLocaleString("id-ID") : "-",
      icon: MailWarning,
      featured: false,
    },
    {
      key: "stores",
      label: "Toko Terdaftar",
      value: summary ? summary.total_stores.toLocaleString("id-ID") : "-",
      icon: Store,
      featured: false,
    },
    {
      key: "subscriptions",
      label: "Langganan Aktif",
      value: summary ? summary.active_subscriptions.toLocaleString("id-ID") : "-",
      icon: Crown,
      featured: false,
    },
    {
      key: "revenue",
      label: "Total Pendapatan",
      value: summary ? formatRupiah(summary.total_revenue) : "-",
      icon: Wallet,
      featured: false,
    },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Beranda Platform
          </h1>
          <p className="text-sm text-gray-500">
            Ringkasan pendaftar, toko, dan langganan di seluruh platform.
          </p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-100">
          Super Admin
        </span>
      </div>

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat ringkasan platform. Coba muat ulang halaman.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(({ key, label, value, icon, featured }) => (
          <StatCard
            key={key}
            label={label}
            value={value}
            change={formatChange(null)}
            icon={icon}
            featured={featured}
            loading={isLoading}
          />
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memuat data platform...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* Pendaftar terbaru */}
          <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 p-6">
              <div>
                <h2 className="text-lg font-semibold leading-tight text-gray-800">
                  Pendaftar Terbaru
                </h2>
                <p className="text-sm text-gray-500">
                  Akun pemilik toko yang baru mendaftar
                </p>
              </div>
              <Link
                to="/registrants"
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Lihat semua
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Nama</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 text-right font-semibold">Toko</th>
                    <th className="px-6 py-3 font-semibold">Terdaftar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(summary?.recent_registrants ?? []).map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/40">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-800">
                          {item.full_name}
                        </p>
                        <p className="truncate text-xs text-gray-400">
                          {item.email}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusBadge(item.status)}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-gray-600 tabular-nums">
                        {item.store_count.toLocaleString("id-ID")}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                        {formatDate(item.created_at)}
                      </td>
                    </tr>
                  ))}
                  {!isLoading &&
                    (summary?.recent_registrants ?? []).length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-6 py-10 text-center text-sm text-gray-400"
                        >
                          Belum ada pendaftar.
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Toko terbaru */}
          <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 p-6">
              <div>
                <h2 className="text-lg font-semibold leading-tight text-gray-800">
                  Toko Terbaru
                </h2>
                <p className="text-sm text-gray-500">
                  Toko yang baru terdaftar di platform
                </p>
              </div>
              <Link
                to="/registered-stores"
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Lihat semua
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Toko</th>
                    <th className="px-6 py-3 font-semibold">Pemilik</th>
                    <th className="px-6 py-3 font-semibold">Terdaftar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(summary?.recent_stores ?? []).map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/40">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-800">
                          {item.name_store || `Toko #${item.id}`}
                        </p>
                        <p className="truncate text-xs text-gray-400">
                          {item.addres_store || "-"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-700">
                          {item.owner_name || "-"}
                        </p>
                        <p className="truncate text-xs text-gray-400">
                          {item.owner_email || "-"}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                        {item.created_at ? formatDate(item.created_at) : "-"}
                      </td>
                    </tr>
                  ))}
                  {!isLoading && (summary?.recent_stores ?? []).length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-6 py-10 text-center text-sm text-gray-400"
                      >
                        Belum ada toko terdaftar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm text-blue-700">
        <Clock className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          Data dihitung langsung dari akun pendaftar, toko, dan tagihan
          langganan yang lunas. Gunakan menu <b>Pendaftar</b> dan{" "}
          <b>Toko Terdaftar</b> untuk melihat seluruh data.
        </p>
      </div>
    </DashboardLayout>
  );
}
