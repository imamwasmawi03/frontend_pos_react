import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Banknote,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  LockKeyhole,
  ReceiptText,
  RotateCcw,
  Store as StoreIcon,
  TrendingDown,
  TrendingUp,
  UnlockKeyhole,
  Wallet,
  X,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useCash, MANUAL_TYPES } from "../../hooks/cash_hook";
import {
  CASH_TRANSACTION_LABEL,
  type CashSession,
} from "../../types/dto_cash";
import { useGetStoresQuery } from "../../features/store/storeApi";

const rupiah = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0) || 0);

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const statusBadge = (status: string) =>
  status === "OPEN"
    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
    : "bg-gray-100 text-gray-600 ring-1 ring-gray-200";

function Stat({
  label,
  value,
  hint,
  tone = "default",
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative" | "warning";
  icon: typeof Wallet;
}) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-600"
      : tone === "negative"
        ? "text-red-600"
        : tone === "warning"
          ? "text-amber-600"
          : "text-gray-800";

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          {label}
        </p>
        <Icon className={`h-4 w-4 ${toneClass}`} />
      </div>
      <p className={`mt-2 text-lg font-semibold ${toneClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

export default function CashPage() {
  const {
    storeId,
    sessions,
    currentSession,
    activeSession,
    report,
    transactions,
    storeReport,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    isLoading,
    isFetching,
    isError,
    isReportLoading,
    isTransactionsLoading,
    isStoreReportLoading,
    statusFilter,
    startDate,
    endDate,
    openingCash,
    openingNotes,
    openError,
    opening,
    closeModal,
    actualCash,
    closeNotes,
    closeError,
    closing,
    txForm,
    txError,
    creatingTx,
    setStatusFilter,
    setStartDate,
    setEndDate,
    setOpeningCash,
    setOpeningNotes,
    setActualCash,
    setCloseNotes,
    goToPage,
    selectSession,
    handleOpen,
    openCloseModal,
    closeCloseModal,
    handleClose,
    updateTxForm,
    handleTransaction,
    resetFilters,
  } = useCash();

  const { data: storeData } = useGetStoresQuery({
    page_size: 100,
    order_by: "id",
  });

  const storeName = (id: number) =>
    storeData?.data.find((s) => s.id === id)?.name_store ?? `Toko #${id}`;

  const stats = report
    ? [
        {
          label: "Saldo Awal",
          value: rupiah(report.opening_cash),
          icon: Wallet,
        },
        {
          label: "Penjualan Tunai",
          value: rupiah(report.cash_sales),
          icon: TrendingUp,
          tone: "positive" as const,
        },
        {
          label: "Uang Masuk",
          value: rupiah(report.cash_in),
          icon: ArrowDownCircle,
          tone: "positive" as const,
        },
        {
          label: "Uang Keluar",
          value: rupiah(report.cash_out),
          icon: ArrowUpCircle,
          tone: "negative" as const,
        },
        {
          label: "Pengeluaran",
          value: rupiah(report.expense),
          icon: ReceiptText,
          tone: "negative" as const,
        },
        {
          label: "Refund",
          value: rupiah(report.refund),
          icon: RotateCcw,
          tone: "negative" as const,
        },
        {
          label: "Kas Seharusnya",
          value: rupiah(report.expected_cash),
          icon: FileText,
        },
        {
          label: "Kas Aktual",
          value: report.actual_cash
            ? rupiah(report.actual_cash)
            : "Belum ditutup",
          icon: Banknote,
        },
        {
          label: "Selisih Kas",
          value: report.cash_difference
            ? rupiah(report.cash_difference)
            : "-",
          icon: TrendingDown,
          tone:
            Number(report.cash_difference ?? 0) < 0
              ? ("negative" as const)
              : ("positive" as const),
        },
      ]
    : [];

  const selectedStoreLabel = storeId !== null ? storeName(storeId) : "Semua Toko";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
              <Banknote className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Kas & Sesi Kas
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Buka sesi, catat transaksi tunai, dan tutup kas per toko.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-blue-50 px-4 py-3 text-sm text-blue-700">
            <StoreIcon className="h-4 w-4" />
            <span className="font-semibold">{selectedStoreLabel}</span>
          </div>
        </div>

        {storeId === null && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              Pilih toko di header untuk membuka sesi kas. Daftar sesi dan
              laporan agregat tetap dapat dilihat dalam lingkup akses Anda.
            </p>
          </div>
        )}

        {/* Active session / open form */}
        {storeId !== null && (
          <section>
            {activeSession && activeSession.status === "OPEN" ? (
              <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-200">
                      <UnlockKeyhole className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-gray-800">
                          Sesi Kas Aktif
                        </h2>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                          OPEN
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-600">
                        {activeSession.cashier_name ?? "Kasir"} · dibuka{" "}
                        {formatDateTime(activeSession.opened_at)}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:grid-cols-4">
                        <p className="text-gray-500">
                          Saldo awal:{" "}
                          <span className="font-semibold text-gray-800">
                            {rupiah(activeSession.opening_cash)}
                          </span>
                        </p>
                        <p className="text-gray-500">
                          Penjualan:{" "}
                          <span className="font-semibold text-gray-800">
                            {rupiah(activeSession.total_cash_sales)}
                          </span>
                        </p>
                        <p className="text-gray-500">
                          Kas seharusnya:{" "}
                          <span className="font-semibold text-gray-800">
                            {rupiah(activeSession.expected_cash)}
                          </span>
                        </p>
                        <p className="text-gray-500">
                          Transaksi:{" "}
                          <span className="font-semibold text-gray-800">
                            {activeSession.transaction_count}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openCloseModal}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 text-sm font-semibold text-white transition hover:bg-gray-800"
                  >
                    <LockKeyhole className="h-4 w-4" />
                    Tutup Sesi
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleOpen}
                className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                    <UnlockKeyhole className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">
                      Buka Sesi Kas
                    </h2>
                    <p className="text-sm text-gray-500">
                      Masukkan saldo awal kas fisik. Satu kasir hanya boleh
                      memiliki satu sesi aktif per toko.
                    </p>
                  </div>
                </div>

                {openError && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {openError}
                  </div>
                )}

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Saldo Awal Kas (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      required
                      value={openingCash}
                      onChange={(e) => setOpeningCash(e.target.value)}
                      placeholder="0"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Catatan (opsional)
                    </label>
                    <input
                      value={openingNotes}
                      onChange={(e) => setOpeningNotes(e.target.value)}
                      placeholder="Mis. kas pagi"
                      className={inputClass}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={opening}
                  className="mt-5 flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-70"
                >
                  {opening ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UnlockKeyhole className="h-4 w-4" />
                  )}
                  {opening ? "Membuka..." : "Buka Sesi"}
                </button>
              </form>
            )}
          </section>
        )}

        {/* Current session report */}
        {currentSession && (
          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Laporan Sesi #{currentSession.id}
                </h2>
                <p className="text-sm text-gray-500">
                  {currentSession.cashier_name ?? "Kasir"} ·{" "}
                  {formatDateTime(currentSession.opened_at)} s.d.{" "}
                  {currentSession.closed_at
                    ? formatDateTime(currentSession.closed_at)
                    : "sekarang"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex w-fit items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(
                    currentSession.status
                  )}`}
                >
                  {currentSession.status === "OPEN" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <LockKeyhole className="h-3.5 w-3.5" />
                  )}
                  {currentSession.status}
                </span>
                {currentSession.status === "OPEN" && (
                  <button
                    type="button"
                    onClick={openCloseModal}
                    className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-gray-800"
                  >
                    <LockKeyhole className="h-3.5 w-3.5" />
                    Tutup Sesi
                  </button>
                )}
              </div>
            </div>

            {isReportLoading ? (
              <div className="rounded-2xl bg-white p-6 text-sm text-gray-500 shadow-sm">
                Memuat laporan...
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
                {stats.map((stat) => (
                  <Stat key={stat.label} {...stat} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Transactions */}
        {currentSession && (
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-gray-800">
                Catat Transaksi Kas
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Hanya sesi yang masih OPEN yang bisa menerima transaksi.
              </p>

              {currentSession.status !== "OPEN" ? (
                <div className="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                  Sesi sudah ditutup. Histori transaksi tidak dapat diubah.
                </div>
              ) : (
                <form onSubmit={handleTransaction} className="mt-4 space-y-3">
                  {txError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                      {txError}
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Tipe
                    </label>
                    <select
                      value={txForm.transaction_type}
                      onChange={(e) =>
                        updateTxForm({
                          transaction_type: e.target
                            .value as typeof txForm.transaction_type,
                        })
                      }
                      className={inputClass}
                    >
                      {MANUAL_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {CASH_TRANSACTION_LABEL[type]}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-gray-500">
                      Pengeluaran toko dicatat di menu Pengeluaran dan otomatis
                      mengurangi kas jika memilih "Bayar dari kas".
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Nominal (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      required
                      value={txForm.amount}
                      onChange={(e) => updateTxForm({ amount: e.target.value })}
                      placeholder="0"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Keterangan
                    </label>
                    <input
                      required
                      value={txForm.description}
                      onChange={(e) =>
                        updateTxForm({ description: e.target.value })
                      }
                      placeholder="Mis. tambah modal kas"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">
                        Ref. Tipe
                      </label>
                      <input
                        value={txForm.reference_type}
                        onChange={(e) =>
                          updateTxForm({ reference_type: e.target.value })
                        }
                        placeholder="ORDER"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">
                        Ref. ID
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={txForm.reference_id}
                        onChange={(e) =>
                          updateTxForm({ reference_id: e.target.value })
                        }
                        placeholder="-"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingTx}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 disabled:opacity-70"
                  >
                    {creatingTx ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ReceiptText className="h-4 w-4" />
                    )}
                    {creatingTx ? "Menyimpan..." : "Simpan Transaksi"}
                  </button>
                </form>
              )}
            </div>

            <div className="xl:col-span-2">
              <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                  <h3 className="text-base font-semibold text-gray-800">
                    Histori Transaksi Sesi
                  </h3>
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                    {transactions.length} transaksi
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-400">
                      <tr>
                        <th className="px-5 py-3 font-medium">Waktu</th>
                        <th className="px-5 py-3 font-medium">Tipe</th>
                        <th className="px-5 py-3 font-medium">Keterangan</th>
                        <th className="px-5 py-3 font-medium">Oleh</th>
                        <th className="px-5 py-3 text-right font-medium">
                          Nominal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {isTransactionsLoading ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-8 text-center text-gray-500"
                          >
                            Memuat transaksi...
                          </td>
                        </tr>
                      ) : transactions.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-8 text-center text-gray-500"
                          >
                            Belum ada transaksi pada sesi ini.
                          </td>
                        </tr>
                      ) : (
                        transactions.map((trx) => (
                          <tr key={trx.id} className="hover:bg-gray-50">
                            <td className="whitespace-nowrap px-5 py-3 text-gray-500">
                              {formatDateTime(trx.created_at)}
                            </td>
                            <td className="px-5 py-3">
                              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                {CASH_TRANSACTION_LABEL[trx.transaction_type] ??
                                  trx.transaction_type}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-gray-700">
                              {trx.description ?? "-"}
                              {trx.reference_id != null && (
                                <span className="ml-1 text-xs text-gray-400">
                                  ({trx.reference_type ?? "REF"}#{trx.reference_id})
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3 text-gray-500">
                              {trx.created_by_name ?? `User #${trx.created_by}`}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-gray-800">
                              {rupiah(trx.amount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Session history */}
        <section className="rounded-3xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Daftar Sesi Kas
              </h2>
              <p className="text-sm text-gray-500">
                {totalItems} sesi ditemukan{isFetching ? " · memperbarui..." : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as typeof statusFilter);
                  goToPage(1);
                }}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700"
              >
                <option value="">Semua Status</option>
                <option value="OPEN">Open</option>
                <option value="CLOSED">Closed</option>
              </select>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-gray-400" />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    goToPage(1);
                  }}
                  className="rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700"
                />
                <span className="text-gray-400">-</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    goToPage(1);
                  }}
                  className="rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700"
                />
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {isError ? (
            <div className="p-6 text-sm text-red-600">
              Gagal memuat sesi kas.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Sesi</th>
                    <th className="px-5 py-3 font-medium">Kasir</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Dibuka</th>
                    <th className="px-5 py-3 font-medium">Ditutup</th>
                    <th className="px-5 py-3 text-right font-medium">
                      Saldo Awal
                    </th>
                    <th className="px-5 py-3 text-right font-medium">
                      Seharusnya
                    </th>
                    <th className="px-5 py-3 text-right font-medium">Aktual</th>
                    <th className="px-5 py-3 text-right font-medium">
                      Selisih
                    </th>
                    <th className="px-5 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-5 py-8 text-center text-gray-500"
                      >
                        Memuat sesi...
                      </td>
                    </tr>
                  ) : sessions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-5 py-8 text-center text-gray-500"
                      >
                        Belum ada sesi kas.
                      </td>
                    </tr>
                  ) : (
                    sessions.map((session: CashSession) => (
                      <tr
                        key={session.id}
                        className={`hover:bg-gray-50 ${
                          currentSession?.id === session.id ? "bg-blue-50/50" : ""
                        }`}
                      >
                        <td className="px-5 py-3 font-semibold text-gray-800">
                          #{session.id}
                          <span className="ml-2 text-xs font-normal text-gray-400">
                            {storeName(session.store_id)}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-gray-600">
                          {session.cashier_name ?? `User #${session.cashier_id}`}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadge(
                              session.status
                            )}`}
                          >
                            {session.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-gray-500">
                          {formatDateTime(session.opened_at)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-gray-500">
                          {formatDateTime(session.closed_at)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right text-gray-700">
                          {rupiah(session.opening_cash)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right text-gray-700">
                          {rupiah(session.expected_cash)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right text-gray-700">
                          {session.actual_cash
                            ? rupiah(session.actual_cash)
                            : "-"}
                        </td>
                        <td
                          className={`whitespace-nowrap px-5 py-3 text-right font-semibold ${
                            Number(session.cash_difference ?? 0) < 0
                              ? "text-red-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {session.cash_difference
                            ? rupiah(session.cash_difference)
                            : "-"}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => selectSession(session)}
                            className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                          >
                            Lihat
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col items-center justify-between gap-2 border-t border-gray-100 px-5 py-3 text-sm text-gray-500 sm:flex-row">
            <p>
              Menampilkan {from}-{to} dari {totalItems} sesi
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-600 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-semibold text-gray-600">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-600 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Store / owner aggregate report */}
        {storeReport && (
          <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Rekap Kas per Toko
                </h2>
                <p className="text-sm text-gray-500">
                  {storeReport.totals.session_count} sesi ·{" "}
                  {rupiah(storeReport.totals.cash_sales)} penjualan tunai ·{" "}
                  {rupiah(storeReport.totals.cash_difference)} selisih
                </p>
              </div>
              {isStoreReportLoading && (
                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
              )}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Toko</th>
                    <th className="px-4 py-3 text-right font-medium">Sesi</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Saldo Awal
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Penjualan
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Masuk
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Keluar
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Pengeluaran
                    </th>
                    <th className="px-4 py-3 text-right font-medium">Refund</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Seharusnya
                    </th>
                    <th className="px-4 py-3 text-right font-medium">Aktual</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Selisih
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {storeReport.by_store.length === 0 ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        Belum ada data kas pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    storeReport.by_store.map((row) => (
                      <tr key={row.store_id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-semibold text-gray-800">
                          {row.store_name}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {row.session_count}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.opening_cash)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.cash_sales)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.cash_in)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.cash_out)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.expense)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.refund)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.expected_cash)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          {rupiah(row.actual_cash)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-semibold ${
                            Number(row.cash_difference) < 0
                              ? "text-red-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {rupiah(row.cash_difference)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* Close session modal */}
      {closeModal && currentSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={closeCloseModal}
        >
          <form
            onSubmit={handleClose}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between px-6 pb-4 pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-gray-800 to-gray-700 text-white shadow-lg">
                  <LockKeyhole className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    Tutup Sesi Kas
                  </h3>
                  <p className="text-sm text-gray-500">
                    Sesi #{currentSession.id} ·{" "}
                    {currentSession.cashier_name ?? "Kasir"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={closeCloseModal}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 pb-2">
              {closeError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {closeError}
                </div>
              )}

              <div className="rounded-xl bg-gray-50 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Kas seharusnya</span>
                  <span className="font-semibold text-gray-800">
                    {rupiah(currentSession.expected_cash)}
                  </span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-gray-500">Penjualan tunai</span>
                  <span className="font-semibold text-gray-800">
                    {rupiah(currentSession.total_cash_sales)}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Saldo Aktual Kas (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-gray-400">
                  Masukkan hasil hitung fisik uang di laci kas.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Catatan (opsional)
                </label>
                <input
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Mis. selisih karena kembalian"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 p-6">
              <button
                type="button"
                onClick={closeCloseModal}
                className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={closing}
                className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gray-900 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-70"
              >
                {closing ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <LockKeyhole className="h-5 w-5" />
                )}
                {closing ? "Menutup..." : "Tutup Sesi"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
