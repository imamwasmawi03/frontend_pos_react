import { useMemo, useState } from "react";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Coins,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import {
  useGetMemberSummaryQuery,
  useGetMembersQuery,
} from "../../features/loyalty/loyaltyApi";
import { useDebounce } from "../../utils/useDebounce";
import {
  formatPoints,
  type Member,
  type MemberListParams,
} from "../../types/dto_loyalty";
import PointMemberModal from "./PointMemberModal";
import { StatusBadge, TierBadge } from "./memberUi";
import { initials } from "./memberHelpers";

const PAGE_SIZE = 10;

/**
 * Halaman Point: hanya menampilkan data member pelanggan beserta saldo dan
 * riwayat point. Data induk pelanggan (nama, kontak, status member) dikelola
 * di halaman Pelanggan; di sini kasir/manager hanya melihat saldo dan
 * menyesuaikan point.
 */
export default function PointPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
  const debouncedSearch = useDebounce(search, 350);

  const params: MemberListParams = {
    page,
    page_size: PAGE_SIZE,
    order_by: "name",
    order_direction: "asc",
    ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    ...(statusFilter === "active" ? { is_active: "true" as const } : {}),
    ...(statusFilter === "inactive" ? { is_active: "false" as const } : {}),
  };

  const { data: listData, isLoading, isFetching, isError } = useGetMembersQuery(params);
  const { data: summaryData } = useGetMemberSummaryQuery();

  const members = listData?.data ?? [];
  const pagination = listData?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;
  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);
  const summary = summaryData?.data;

  const [detail, setDetail] = useState<Member | null>(null);

  const stats = useMemo(
    () => [
      {
        label: "Total Member",
        value: formatPoints(summary?.total_members ?? totalItems),
        icon: Users,
        featured: true,
      },
      { label: "Member Aktif", value: formatPoints(summary?.active_members ?? 0), icon: Activity },
      { label: "Total Point Beredar", value: formatPoints(summary?.total_points ?? 0), icon: Coins },
      { label: "Hasil Filter", value: formatPoints(totalItems), icon: Search },
    ],
    [summary, totalItems],
  );

  const goToPage = (next: number) => {
    if (next >= 1 && next <= totalPages) setPage(next);
  };

  return (
    <DashboardLayout>
      <div>
        <h1 className="text-xl font-semibold leading-tight text-gray-800">Point</h1>
        <p className="text-sm text-gray-500">
          Saldo dan riwayat point member pelanggan untuk semua toko milik Anda
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, featured }) => (
          <div
            key={label}
            className={
              featured
                ? "relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-500 p-5 text-white shadow-lg shadow-blue-200"
                : "rounded-3xl border border-gray-100 bg-white p-5 shadow-sm"
            }
          >
            {featured && (
              <>
                <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
                <div className="absolute -bottom-10 right-10 h-20 w-20 rounded-full bg-white/10" />
              </>
            )}
            <div className="relative flex items-center gap-4">
              <div
                className={
                  featured
                    ? "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white"
                    : "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600"
                }
              >
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className={featured ? "text-sm text-blue-100" : "text-sm text-gray-500"}>{label}</p>
                <p className={featured ? "truncate text-2xl font-bold" : "truncate text-2xl font-bold text-gray-900"}>
                  {value}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Saldo Point Member</h2>
              <p className="text-sm text-gray-500">
                {totalItems} member ditemukan. Data pelanggan diubah di halaman Pelanggan.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative sm:w-72">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari nomor, nama, telepon, email"
                  className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">
                {[
                  { value: "" as const, label: "Semua" },
                  { value: "active" as const, label: "Aktif" },
                  { value: "inactive" as const, label: "Nonaktif" },
                ].map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => {
                      setStatusFilter(option.value);
                      setPage(1);
                    }}
                    className={
                      statusFilter === option.value
                        ? "rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 shadow-sm"
                        : "rounded-lg px-3 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                  setPage(1);
                }}
                title="Reset filter"
                aria-label="Reset filter"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat saldo point...
          </div>
        )}

        {isError && (
          <div className="mx-6 mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            Gagal memuat data point. Coba muat ulang halaman.
          </div>
        )}

        {!isLoading && !isError && members.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <Coins className="h-7 w-7" />
            </div>
            <div>
              <p className="font-semibold text-gray-800">Belum ada member</p>
              <p className="max-w-sm text-sm text-gray-500">
                {search || statusFilter
                  ? "Tidak ada member yang cocok dengan filter."
                  : "Aktifkan status member pada halaman Pelanggan agar pelanggan mulai mengumpulkan point."}
              </p>
            </div>
          </div>
        )}

        {members.length > 0 && (
          <div className={`overflow-x-auto ${isFetching ? "opacity-60 transition" : ""}`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Member</th>
                  <th className="px-4 py-3 font-semibold">Kontak</th>
                  <th className="px-4 py-3 font-semibold">Tier</th>
                  <th className="px-4 py-3 font-semibold">Point</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {members.map((member) => (
                  <tr
                    key={member.id}
                    className="cursor-pointer transition hover:bg-blue-50/40"
                    onClick={() => setDetail(member)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-sm font-bold text-white">
                          {initials(member.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-800">{member.name}</p>
                          <p className="text-xs text-gray-400">{member.membership_number || "-"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-gray-700">{member.phone || "-"}</p>
                      <p className="text-xs text-gray-400">{member.email || "-"}</p>
                    </td>
                    <td className="px-4 py-4">
                      <TierBadge name={member.membership_tier_name} />
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-semibold text-gray-800">{formatPoints(member.points)}</span>
                      <span className="ml-1 text-xs text-gray-400">poin</span>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge active={member.is_active} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDetail(member);
                        }}
                        className="rounded-xl px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                      >
                        Riwayat Point
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalItems > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-6 py-4 text-sm text-gray-500 sm:flex-row">
            <p>
              Menampilkan {from}–{to} dari {totalItems}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Halaman sebelumnya"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium text-gray-700">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                aria-label="Halaman berikutnya"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {detail && (
        <PointMemberModal
          member={detail}
          onClose={() => setDetail(null)}
          onChanged={(updated) => setDetail(updated)}
        />
      )}
    </DashboardLayout>
  );
}
