import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import Pager from "../../components/stock/Pager";
import { useGetRegistrantsQuery } from "../../features/super_admin/superAdminApi";
import { formatDate } from "../../utils/formatDate";

const PAGE_SIZE = 10;

const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: "", label: "Semua" },
  { key: "PENDING", label: "Menunggu" },
  { key: "ACTIVE", label: "Aktif" },
  { key: "INACTIVE", label: "Nonaktif" },
];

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

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

/** Daftar akun pendaftar (OWNER) lintas tenant — khusus SUPER_ADMIN. */
export default function Registrants() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const { data, isLoading, isFetching, isError, refetch } = useGetRegistrantsQuery({
    page,
    page_size: PAGE_SIZE,
    search: search || undefined,
    status: status || undefined,
  });

  const rows = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function changeStatus(next: string) {
    setStatus(next);
    setPage(1);
  }

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Pendaftar
          </h1>
          <p className="text-sm text-gray-500">
            Seluruh akun pemilik toko yang mendaftar ke platform.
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

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={submitSearch} className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nama atau email..."
              className="h-10 w-full rounded-xl border border-gray-300 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </form>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-gray-100/80 p-1 ring-1 ring-inset ring-gray-200/60">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.key || "all"}
                type="button"
                onClick={() => changeStatus(filter.key)}
                className={
                  status === filter.key
                    ? "rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-600 shadow-sm ring-1 ring-inset ring-gray-200/60"
                    : "rounded-lg px-3.5 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                }
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {isError && (
          <div className="m-4 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            Gagal memuat daftar pendaftar. Coba muat ulang.
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Pendaftar</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 text-right font-semibold">Jumlah Toko</th>
                <th className="px-6 py-3 font-semibold">Terdaftar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((item) => (
                <tr key={item.id} className="group transition hover:bg-blue-50/40">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-xs font-bold text-blue-600 ring-1 ring-inset ring-blue-100">
                        {initials(item.full_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-800">
                          {item.full_name}
                        </p>
                        <p className="truncate text-xs text-gray-400">
                          {item.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusBadge(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-semibold text-gray-800 tabular-nums">
                    {item.store_count.toLocaleString("id-ID")}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                    {formatDate(item.created_at)}
                  </td>
                </tr>
              ))}

              {isLoading && rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-14 text-center">
                    <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Memuat pendaftar...
                    </span>
                  </td>
                </tr>
              )}

              {!isLoading && !isError && rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-14 text-center">
                    <Users className="mx-auto h-10 w-10 text-gray-300" />
                    <p className="mt-3 text-sm font-medium text-gray-700">
                      Tidak ada pendaftar
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Coba ubah kata kunci atau filter status.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!isError && total > 0 && (
          <Pager
            from={from}
            to={to}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="pendaftar"
          />
        )}
      </div>
    </DashboardLayout>
  );
}
