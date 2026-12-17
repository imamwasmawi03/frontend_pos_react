import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import Pager from "../../components/stock/Pager";
import {
  useConfirmSubscriptionMutation,
  useGetSubscribersQuery,
} from "../../features/super_admin/superAdminApi";
import { formatRupiah } from "../../hooks/dashboard_hook";
import { formatDate } from "../../utils/formatDate";
import type { SubscriberItem } from "../../types/dto_super_admin";

const PAGE_SIZE = 10;

const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: "", label: "Semua" },
  { key: "ACTIVE", label: "Aktif" },
  { key: "PENDING", label: "Menunggu" },
  { key: "EXPIRED", label: "Berakhir" },
];

function cycleLabel(cycle: string) {
  return cycle === "tahunan" ? "Tahunan" : "Bulanan";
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

/** Daftar owner yang berlangganan beserta paket terbarunya — SUPER_ADMIN. */
export default function Subscribers() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const { data, isLoading, isFetching, isError, refetch } =
    useGetSubscribersQuery({
      page,
      page_size: PAGE_SIZE,
      search: search || undefined,
      status: status || undefined,
    });
  const [confirmSubscription, confirmState] = useConfirmSubscriptionMutation();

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

  async function handleConfirm(item: SubscriberItem) {
    setNotice("");
    setActionError("");

    const confirmed = window.confirm(
      `Konfirmasi pembayaran ${item.invoice_number} sebesar ${formatRupiah(
        item.total_amount,
      )}? Paket ${item.plan_name} akan aktif.`,
    );
    if (!confirmed) return;

    try {
      const result = await confirmSubscription(item.subscription_id).unwrap();
      setNotice(result.message);
    } catch (error) {
      setActionError(
        (error as { data?: { message?: string } })?.data?.message ??
          "Gagal mengonfirmasi pembayaran langganan.",
      );
    }
  }

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Pelanggan Berlangganan
          </h1>
          <p className="text-sm text-gray-500">
            Daftar pemilik toko yang berlangganan beserta paket dan masa
            aktifnya.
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

      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {actionError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          {actionError}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={submitSearch} className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari pemilik, invoice, atau paket..."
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
            Gagal memuat daftar pelanggan berlangganan. Coba muat ulang.
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Pelanggan</th>
                <th className="px-6 py-3 font-semibold">Paket</th>
                <th className="px-6 py-3 font-semibold">Masa Aktif</th>
                <th className="px-6 py-3 text-right font-semibold">Tagihan</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Sejak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((item) => (
                <tr
                  key={item.owner_id}
                  className="group transition hover:bg-blue-50/40"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-xs font-bold text-blue-600 ring-1 ring-inset ring-blue-100">
                        {initials(item.owner_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-800">
                          {item.owner_name || item.owner_email || "-"}
                        </p>
                        <p className="truncate text-xs text-gray-400">
                          {item.owner_email || "-"}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {item.store_count.toLocaleString("id-ID")} toko
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <p className="flex items-center gap-1.5 font-semibold text-gray-800">
                      <Crown className="h-4 w-4 text-amber-500" />
                      {item.plan_name || "-"}
                    </p>
                    <span className="mt-1 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-600">
                      {cycleLabel(item.billing_cycle)}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-700">
                      {item.period_end ? formatDate(item.period_end) : "-"}
                    </p>
                    <p
                      className={`text-xs ${
                        item.is_active
                          ? "text-emerald-600"
                          : "text-gray-400"
                      }`}
                    >
                      {item.is_active
                        ? `Sisa ${item.days_left.toLocaleString("id-ID")} hari`
                        : "Masa aktif habis"}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <p className="font-semibold text-gray-900 tabular-nums">
                      {formatRupiah(item.total_amount)}
                    </p>
                    <p className="font-mono text-[11px] text-gray-400">
                      {item.invoice_number}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    {item.payment_status.toUpperCase() === "PENDING" ? (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-100">
                          <Clock className="h-3.5 w-3.5" />
                          Menunggu
                        </span>
                        <button
                          type="button"
                          onClick={() => handleConfirm(item)}
                          disabled={confirmState.isLoading}
                          className="mt-2 flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {confirmState.isLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Konfirmasi
                        </button>
                      </>
                    ) : item.is_active ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Aktif
                      </span>
                    ) : item.payment_status.toUpperCase() === "CANCELLED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 ring-1 ring-inset ring-gray-200">
                        <XCircle className="h-3.5 w-3.5" />
                        Dibatalkan
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 ring-1 ring-inset ring-gray-200">
                        <XCircle className="h-3.5 w-3.5" />
                        Berakhir
                      </span>
                    )}
                    <p className="mt-1 text-[11px] text-gray-400">
                      Pembayaran {item.payment_status}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                    {formatDate(item.subscribed_at)}
                  </td>
                </tr>
              ))}

              {isLoading && rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Memuat pelanggan berlangganan...
                    </span>
                  </td>
                </tr>
              )}

              {!isLoading && !isError && rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <Crown className="mx-auto h-10 w-10 text-gray-300" />
                    <p className="mt-3 text-sm font-medium text-gray-700">
                      Belum ada pelanggan berlangganan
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
            label="pelanggan"
          />
        )}
      </div>
    </DashboardLayout>
  );
}
