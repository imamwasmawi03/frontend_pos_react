import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Wallet,
  X,
  Calendar,
  Tag,
  FileText,
  Loader2,
  RotateCcw,
  ReceiptText,
  TrendingDown,
  Store as StoreIcon,
  AlertCircle,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import type { StoreExpense } from "../../types/dto_store_expense";
import { EXPENSE_CATEGORIES } from "../../types/dto_store_expense";
import { useStoreExpense } from "../../hooks/store_expense_hook";
import { useStoreId } from "../../context/StoreContext";
import { useGetStoresQuery } from "../../features/store/storeApi";

const rupiah = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0) || 0);

const formatDate = (value: string) => {
  if (!value) return "-";
  const d = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const plainInputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

export default function StoreExpensePage() {
  const {
    expenses,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    summary,
    openSessions,
    isSessionsLoading,
    isLoading,
    isSummaryLoading,
    isFetching,
    isError,
    isSaving,
    deleting,
    refetch,
    query,
    category,
    startDate,
    endDate,
    showModal,
    editing,
    form,
    formError,
    handleSearch,
    handleCategory,
    handleStartDate,
    handleEndDate,
    resetFilters,
    goToPage,
    updateForm,
    openAdd,
    openEdit,
    closeModal,
    handleSubmit,
    handleDelete,
  } = useStoreExpense();

  const { storeId } = useStoreId();
  const { data: storeData } = useGetStoresQuery({
    page_size: 100,
    order_by: "id",
  });

  const storeName = (id: number) =>
    storeData?.data.find((s) => s.id === id)?.name_store ?? `Toko #${id}`;

  const topCategory = summary?.by_category?.[0];
  const stats = [
    {
      label: "Total Pengeluaran",
      value: rupiah(summary?.total_amount ?? 0),
      icon: Wallet,
      featured: true,
      hint:
        startDate || endDate
          ? "Sesuai periode filter"
          : "Seluruh periode tercatat",
    },
    {
      label: "Jumlah Catatan",
      value: String(summary?.total_count ?? 0),
      icon: ReceiptText,
      hint: "Transaksi pengeluaran",
    },
    {
      label: "Rata-rata",
      value: rupiah(summary?.average_amount ?? 0),
      icon: TrendingDown,
      hint: "Per catatan pengeluaran",
    },
    {
      label: "Kategori Terbesar",
      value: topCategory?.category ?? "-",
      icon: Tag,
      hint: topCategory ? rupiah(topCategory.total_amount) : "Belum ada data",
    },
  ];

  const hasFilter = Boolean(query || category || startDate || endDate);
  const showEmpty = !isLoading && !isError && expenses.length === 0;
  const linkedSessionUnavailable =
    !isSessionsLoading &&
    form.cash_session_id !== "" &&
    !openSessions.some((session) => String(session.id) === form.cash_session_id);

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">
            Pengeluaran Toko
          </h1>
          <p className="text-sm text-gray-500">
            Catat dan pantau pengeluaran operasional masing-masing toko. Centang
            "Bayar dari kas" agar pengeluaran langsung mengurangi saldo kas.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          disabled={storeId === null}
          title={
            storeId === null
              ? "Pilih toko di header untuk mencatat pengeluaran baru"
              : undefined
          }
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Catat Pengeluaran
        </button>
      </div>

      {storeId === null && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Kamu sedang melihat pengeluaran semua toko. Pilih satu toko di
            header untuk menambah pengeluaran baru.
          </p>
        </div>
      )}

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, featured, hint }) => (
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
                <p className={featured ? "text-sm text-blue-100" : "text-sm text-gray-500"}>
                  {label}
                </p>
                <p
                  className={
                    featured
                      ? "truncate text-2xl font-bold"
                      : "truncate text-2xl font-bold text-gray-900"
                  }
                  title={value}
                >
                  {value}
                </p>
                <p className={featured ? "truncate text-xs text-blue-100" : "truncate text-xs text-gray-400"}>
                  {isSummaryLoading ? "Menghitung..." : hint}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* List card */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        {/* Toolbar + filter */}
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">
                Daftar Pengeluaran
              </h2>
              <p className="text-sm text-gray-500">
                {totalItems} catatan ditemukan
                {isFetching && !isLoading ? " · memperbarui..." : ""}
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Cari keterangan atau kategori"
                className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label htmlFor="expenseCategoryFilter" className="mb-1 block text-xs font-medium text-gray-500">
                Kategori
              </label>
              <input
                id="expenseCategoryFilter"
                type="text"
                list="expense-category-filter-options"
                value={category}
                onChange={(e) => handleCategory(e.target.value)}
                placeholder="Semua kategori"
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
              <datalist id="expense-category-filter-options">
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="expenseStartDate" className="mb-1 block text-xs font-medium text-gray-500">
                Dari tanggal
              </label>
              <input
                id="expenseStartDate"
                type="date"
                value={startDate}
                onChange={(e) => handleStartDate(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div>
              <label htmlFor="expenseEndDate" className="mb-1 block text-xs font-medium text-gray-500">
                Sampai tanggal
              </label>
              <input
                id="expenseEndDate"
                type="date"
                value={endDate}
                onChange={(e) => handleEndDate(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasFilter}
                className="flex h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Filter
              </button>
            </div>
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-4 text-sm text-gray-500">Memuat pengeluaran...</p>
          </div>
        )}

        {/* Error */}
        {isError && !isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <X className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Gagal memuat data</p>
            <p className="text-sm text-gray-500">Periksa koneksi atau coba lagi.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Empty */}
        {showEmpty && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
              <Wallet className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">
              {hasFilter ? "Tidak ada pengeluaran yang cocok" : "Belum ada pengeluaran"}
            </p>
            <p className="text-sm text-gray-500">
              {hasFilter
                ? "Coba ubah kata kunci atau periode filter."
                : "Catat pengeluaran operasional toko agar laporan lebih akurat."}
            </p>
            {!hasFilter && storeId !== null && (
              <button
                type="button"
                onClick={openAdd}
                className="mt-4 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Catat Pengeluaran
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {!isError && expenses.length > 0 && (
          <div className={`overflow-x-auto ${isFetching ? "opacity-60 transition" : ""}`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Keterangan</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  {storeId === null && (
                    <th className="px-4 py-3 font-semibold">Toko</th>
                  )}
                  <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {expenses.map((expense: StoreExpense) => (
                  <tr key={expense.id} className="transition hover:bg-blue-50/40">
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        {formatDate(expense.expense_date)}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-800">
                        {expense.description}
                      </p>
                      {expense.cash_session_id !== null && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">
                          <Wallet className="h-3 w-3" />
                          Dibayar dari kas
                        </span>
                      )}
                      {expense.notes && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-gray-400">
                          {expense.notes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
                        <Tag className="h-3 w-3" />
                        {expense.category}
                      </span>
                    </td>
                    {storeId === null && (
                      <td className="whitespace-nowrap px-4 py-4 text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                          <StoreIcon className="h-3.5 w-3.5 text-gray-400" />
                          {storeName(expense.store_id)}
                        </span>
                      </td>
                    )}
                    <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-gray-900">
                      {rupiah(expense.amount)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Ubah ${expense.description}`}
                          onClick={() => openEdit(expense)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${expense.description}`}
                          disabled={deleting}
                          onClick={() => handleDelete(expense)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 p-6 sm:flex-row">
          <p className="text-sm text-gray-500">
            Menampilkan{" "}
            <span className="font-semibold text-gray-800">
              {from}–{to}
            </span>{" "}
            dari <span className="font-semibold text-gray-800">{totalItems}</span>{" "}
            pengeluaran
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              disabled={currentPage === 1}
              onClick={() => goToPage(currentPage - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => goToPage(n)}
                className={
                  n === currentPage
                    ? "flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-md shadow-blue-200"
                    : "flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                }
              >
                {n}
              </button>
            ))}

            <button
              type="button"
              aria-label="Halaman berikutnya"
              disabled={currentPage === totalPages}
              onClick={() => goToPage(currentPage + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Tambah / Ubah */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between px-6 pb-4 pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
                  <Wallet className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    {editing !== null ? "Ubah Pengeluaran" : "Catat Pengeluaran"}
                  </h3>
                  <p className="flex items-center gap-1 text-sm text-gray-500">
                    <StoreIcon className="h-3.5 w-3.5" />
                    {form.store_id ? storeName(Number(form.store_id)) : "Pilih toko di header"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 pb-2">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="expenseDate" className="mb-1 block text-sm font-medium text-gray-700">
                  Tanggal
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="expenseDate"
                    type="date"
                    required
                    value={form.expense_date}
                    onChange={(e) => updateForm({ expense_date: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="expenseCategory" className="mb-1 block text-sm font-medium text-gray-700">
                  Kategori
                </label>
                <div className="relative">
                  <Tag className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="expenseCategory"
                    type="text"
                    list="expense-category-options"
                    required
                    value={form.category}
                    onChange={(e) => updateForm({ category: e.target.value })}
                    placeholder="mis. Operasional"
                    className={inputClass}
                  />
                  <datalist id="expense-category-options">
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label htmlFor="expenseDescription" className="mb-1 block text-sm font-medium text-gray-700">
                  Keterangan
                </label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="expenseDescription"
                    type="text"
                    required
                    value={form.description}
                    onChange={(e) => updateForm({ description: e.target.value })}
                    placeholder="mis. Beli gas dan air minum"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="expenseAmount" className="mb-1 block text-sm font-medium text-gray-700">
                  Nominal
                </label>
                <div className="flex">
                  <span className="flex items-center rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 px-4 text-sm font-semibold text-blue-600">
                    Rp
                  </span>
                  <input
                    id="expenseAmount"
                    type="number"
                    min={0}
                    step="any"
                    required
                    value={form.amount}
                    onChange={(e) => updateForm({ amount: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-r-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="expenseNotes" className="mb-1 block text-sm font-medium text-gray-700">
                  Catatan <span className="text-gray-400">— opsional</span>
                </label>
                <textarea
                  id="expenseNotes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => updateForm({ notes: e.target.value })}
                  placeholder="Detail tambahan, nomor nota, dll."
                  className={`${plainInputClass} resize-none`}
                />
              </div>

              {/* Integrasi kas: satu pengeluaran = satu transaksi kas */}
              <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={form.pay_from_cash}
                    onChange={(e) =>
                      updateForm({
                        pay_from_cash: e.target.checked,
                        cash_session_id: e.target.checked
                          ? form.cash_session_id
                          : "",
                      })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-700">
                      Bayar dari kas
                    </span>
                    <span className="block text-xs text-gray-500">
                      Pengeluaran otomatis dicatat sebagai transaksi kas dan
                      mengurangi saldo sesi yang dipilih.
                    </span>
                  </span>
                </label>

                {form.pay_from_cash && (
                  <div className="mt-3">
                    <label
                      htmlFor="expenseCashSession"
                      className="mb-1 block text-xs font-medium text-gray-600"
                    >
                      Sesi kas
                    </label>
                    {isSessionsLoading ? (
                      <div className="flex items-center gap-2 py-2 text-xs text-gray-500">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Memuat sesi kas...
                      </div>
                    ) : (
                      <select
                        id="expenseCashSession"
                        value={form.cash_session_id}
                        onChange={(e) =>
                          updateForm({ cash_session_id: e.target.value })
                        }
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                      >
                        <option value="">Pilih sesi kas</option>
                        {openSessions.map((session) => (
                          <option key={session.id} value={String(session.id)}>
                            Sesi #{session.id} ·{" "}
                            {session.cashier_name ??
                              `Kasir #${session.cashier_id}`}{" "}
                            · {formatDate(session.opened_at)}
                          </option>
                        ))}
                        {form.cash_session_id !== "" &&
                          !openSessions.some(
                            (session) =>
                              String(session.id) === form.cash_session_id,
                          ) && (
                            <option value={form.cash_session_id}>
                              Sesi #{form.cash_session_id} (tidak aktif)
                            </option>
                          )}
                      </select>
                    )}

                    {openSessions.length === 0 && !isSessionsLoading && (
                      <p className="mt-2 text-xs text-amber-600">
                        Belum ada sesi kas terbuka untuk toko ini. Buka sesi kas
                        di menu Kas terlebih dahulu.
                      </p>
                    )}

                    {linkedSessionUnavailable && (
                      <p className="mt-2 text-xs text-amber-600">
                        Sesi kas ini tidak sedang terbuka. Pengeluaran yang sudah
                        terhubung ke sesi tertutup tidak bisa diubah atau
                        dihapus.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 p-6">
              <button
                type="button"
                onClick={closeModal}
                className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-70"
              >
                {isSaving ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Wallet className="h-5 w-5" />
                )}
                {isSaving
                  ? "Menyimpan..."
                  : editing !== null
                    ? "Simpan Perubahan"
                    : "Simpan Pengeluaran"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
