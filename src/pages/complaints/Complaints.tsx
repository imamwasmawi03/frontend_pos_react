import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  Inbox,
  LifeBuoy,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Store as StoreIcon,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import Pager from "../../components/stock/Pager";
import ComplaintDetailModal from "../../components/complaint/ComplaintDetailModal";
import ComplaintFormModal from "../../components/complaint/ComplaintFormModal";
import {
  ComplaintPriorityBadge,
  ComplaintStatusBadge,
} from "../../components/complaint/ComplaintBadges";
import { complaintCategoryLabel } from "../../utils/complaint";
import {
  useGetAllComplaintsQuery,
  useGetMyComplaintsQuery,
} from "../../features/complaint/complaintApi";
import { useGetHeaderStoresQuery } from "../../features/store/storeApi";
import { useSession } from "../../context/SessionContext";
import { useStoreId } from "../../context/StoreContext";
import {
  COMPLAINT_CATEGORY_OPTIONS,
  COMPLAINT_PRIORITY_OPTIONS,
  COMPLAINT_STATUS_OPTIONS,
  type ComplaintItem,
} from "../../types/dto_complaint";
import { formatDate } from "../../utils/formatDate";

const PAGE_SIZE = 10;

const inputClass =
  "h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Complaints() {
  const { role } = useSession();
  const superAdmin = role === "SUPER_ADMIN";
  const { storeId } = useStoreId();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<ComplaintItem | null>(null);

  const listParams = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      search: search || undefined,
      status: status || undefined,
      category: category || undefined,
      priority: priority || undefined,
    }),
    [page, search, status, category, priority],
  );

  const {
    data: mineData,
    isLoading: mineLoading,
    isFetching: mineFetching,
    isError: mineError,
    refetch: refetchMine,
  } = useGetMyComplaintsQuery(listParams, { skip: superAdmin });

  const {
    data: allData,
    isLoading: allLoading,
    isFetching: allFetching,
    isError: allError,
    refetch: refetchAll,
  } = useGetAllComplaintsQuery(listParams, { skip: !superAdmin });

  const { data: storeData } = useGetHeaderStoresQuery(
    {
      page: 1,
      page_size: 100,
      order_by: "id",
      order_direction: "asc",
    },
    { skip: superAdmin },
  );

  const data = superAdmin ? allData : mineData;
  const isLoading = superAdmin ? allLoading : mineLoading;
  const isFetching = superAdmin ? allFetching : mineFetching;
  const isError = superAdmin ? allError : mineError;
  const refetch = superAdmin ? refetchAll : refetchMine;

  const rows = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const stores = storeData?.data ?? [];

  const hasFilter = Boolean(
    search || status || category || (superAdmin && priority),
  );

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setCategory("");
    setPriority("");
    setPage(1);
  }

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {superAdmin ? "Pengaduan Pengguna" : "Pengaduan"}
          </h1>
          <p className="text-sm text-gray-500">
            {superAdmin
              ? "Tindak lanjuti kendala yang dilaporkan owner, manajer, dan kasir."
              : "Kirim kendala atau masukan dan pantau tanggapan dari tim platform."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Muat ulang
          </button>
          {!superAdmin && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Buat Pengaduan
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <form
            onSubmit={submitSearch}
            className="relative w-full lg:max-w-sm"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nomor tiket, subjek, atau deskripsi..."
              className="h-10 w-full rounded-xl border border-gray-300 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Semua status</option>
              {COMPLAINT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Semua kategori</option>
              {COMPLAINT_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {superAdmin && (
              <select
                value={priority}
                onChange={(event) => {
                  setPriority(event.target.value);
                  setPage(1);
                }}
                className={inputClass}
              >
                <option value="">Semua prioritas</option>
                {COMPLAINT_PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}

            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 rounded-xl border border-gray-300 px-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {isError && (
          <div className="m-4 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            Gagal memuat daftar pengaduan. Coba muat ulang.
          </div>
        )}

        {superAdmin ? (
          /* ==================== TAMPILAN SUPER_ADMIN ==================== */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Tiket</th>
                  <th className="px-6 py-3 font-semibold">Pelapor</th>
                  <th className="px-6 py-3 font-semibold">Toko</th>
                  <th className="px-6 py-3 font-semibold">Kategori</th>
                  <th className="px-6 py-3 font-semibold">Prioritas</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Dibuat</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="transition hover:bg-blue-50/40"
                  >
                    <td className="px-6 py-4">
                      <p className="max-w-[240px] truncate font-semibold text-gray-800">
                        {ticket.subject}
                      </p>
                      <p className="font-mono text-[11px] text-gray-400">
                        {ticket.ticket_number}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-700">
                        {ticket.user_name || "-"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {ticket.user_email || "-"}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {ticket.store_name ?? "Umum"}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {complaintCategoryLabel(ticket.category)}
                    </td>
                    <td className="px-6 py-4">
                      <ComplaintPriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-6 py-4">
                      <ComplaintStatusBadge status={ticket.status} />
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                      {formatDateTime(ticket.created_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(ticket)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-blue-300 hover:text-blue-600"
                      >
                        Tindak Lanjut
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}

                {isLoading && rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-14 text-center">
                      <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Memuat pengaduan...
                      </span>
                    </td>
                  </tr>
                )}

                {!isLoading && !isError && rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-14 text-center">
                      <Inbox className="mx-auto h-10 w-10 text-gray-300" />
                      <p className="mt-3 text-sm font-medium text-gray-700">
                        Belum ada pengaduan
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        Coba ubah kata kunci atau filter.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* ==================== TAMPILAN PELAPOR ==================== */
          <div className="space-y-3 p-4">
            {rows.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => setSelected(ticket)}
                className="w-full rounded-2xl border border-gray-200/80 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/30"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-600">
                        {ticket.ticket_number}
                      </span>
                      <ComplaintStatusBadge status={ticket.status} />
                      <ComplaintPriorityBadge priority={ticket.priority} />
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-gray-800">
                      {ticket.subject}
                    </h3>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-gray-600">
                  {ticket.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-500">
                  <span>{complaintCategoryLabel(ticket.category)}</span>
                  <span className="flex items-center gap-1">
                    <StoreIcon className="h-3.5 w-3.5" />
                    {ticket.store_name ?? "Pengaduan umum"}
                  </span>
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(ticket.created_at)}
                  </span>
                </div>

                {ticket.admin_response && (
                  <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-xs text-emerald-700">
                    <span className="font-semibold">Tanggapan: </span>
                    {ticket.admin_response}
                  </div>
                )}
              </button>
            ))}

            {isLoading && rows.length === 0 && (
              <div className="py-14 text-center">
                <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Memuat pengaduan...
                </span>
              </div>
            )}

            {!isLoading && !isError && rows.length === 0 && (
              <div className="py-14 text-center">
                <LifeBuoy className="mx-auto h-10 w-10 text-gray-300" />
                <p className="mt-3 text-sm font-medium text-gray-700">
                  Belum ada pengaduan
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Klik "Buat Pengaduan" untuk menyampaikan kendala.
                </p>
              </div>
            )}
          </div>
        )}

        {!isError && total > 0 && (
          <Pager
            from={from}
            to={to}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="pengaduan"
          />
        )}
      </div>

      {showForm && (
        <ComplaintFormModal
          stores={stores}
          defaultStoreId={storeId}
          onClose={() => setShowForm(false)}
        />
      )}

      {selected && (
        <ComplaintDetailModal
          ticket={selected}
          canHandle={superAdmin}
          onClose={() => setSelected(null)}
        />
      )}
    </DashboardLayout>
  );
}
