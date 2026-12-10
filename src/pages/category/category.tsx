import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Tags,
  X,
  Loader2,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import type { Category as CategoryData } from "../../types/dto_category";
import { useCategory, STATUSES, isActiveStatus } from "../../hooks/category_hook"; // sesuaikan path hook

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const statusLabel = (v: string) => (isActiveStatus(v) ? "Aktif" : "Nonaktif");

export default function Category() {
  const {
    categories,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    isLoading,
    isFetching,
    isError,
    isSaving,
    deleting,
    refetch,
    view,
    setView,
    query,
    showModal,
    editingId,
    form,
    formError,
    handleSearch,
    goToPage,
    updateForm,
    openAdd,
    openEdit,
    closeModal,
    handleSubmit,
    handleDelete,
  } = useCategory();

  const showEmpty = !isLoading && !isError && categories.length === 0;

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Kategori</h1>
          <p className="text-sm text-gray-500">Kelompokkan produk agar mudah dicari di kasir</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          Kategori Baru
        </button>
      </div>

      {/* List card */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        {/* Toolbar */}
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Semua Kategori</h2>
              <p className="text-sm text-gray-500">{totalItems} kategori ditemukan</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Cari kategori"
                  className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* View toggle */}
              <div className="flex items-center gap-1 rounded-xl bg-gray-100 p-1">
                <button
                  type="button"
                  aria-label="Tampilan kartu"
                  onClick={() => setView("card")}
                  className={
                    view === "card"
                      ? "flex h-8 w-8 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm"
                      : "flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:text-gray-800"
                  }
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Tampilan tabel"
                  onClick={() => setView("table")}
                  className={
                    view === "table"
                      ? "flex h-8 w-8 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm"
                      : "flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:text-gray-800"
                  }
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-4 text-sm text-gray-500">Memuat data kategori...</p>
          </div>
        )}

        {/* Error state */}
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

        {/* Empty state */}
        {showEmpty && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
              <Tags className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Kategori tidak ditemukan</p>
            <p className="text-sm text-gray-500">Coba ubah kata kunci pencarian.</p>
          </div>
        )}

        {/* Card view */}
        {!isError && categories.length > 0 && view === "card" && (
          <div
            className={`grid grid-cols-1 gap-4 px-6 pb-6 sm:grid-cols-4 xl:grid-cols-4 ${
              isFetching ? "opacity-60 transition" : ""
            }`}
          >
            {categories.map((c: CategoryData) => {
              const active = isActiveStatus(c.status);
              return (
                <div
                  key={c.id}
                  className="group rounded-3xl border border-gray-100 bg-white p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
                >
                  {/* Icon area */}
                  <div
                    className={
                      active
                        ? "relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-blue-50 to-white"
                        : "relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-gray-100 via-gray-50 to-white"
                    }
                  >
                    <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-200/40" />
                    <div className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-blue-200/30" />
                    <Tags
                      className={
                        active
                          ? "relative h-12 w-12 text-blue-600 drop-shadow-md transition duration-300 group-hover:-rotate-6 group-hover:scale-110"
                          : "relative h-12 w-12 text-gray-400 opacity-50 drop-shadow-md"
                      }
                    />

                    <span
                      className={
                        active
                          ? "absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-blue-600 backdrop-blur"
                          : "absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-gray-500 backdrop-blur"
                      }
                    >
                      <span
                        className={
                          active
                            ? "h-1.5 w-1.5 rounded-full bg-blue-600"
                            : "h-1.5 w-1.5 rounded-full bg-gray-400"
                        }
                      />
                      {statusLabel(c.status)}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="mt-3 flex items-end justify-between gap-2 px-1 pb-1">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-800">{c.category}</p>
                      <p className="text-xs text-gray-400">
                        {c.parent_id != null ? `Subkategori dari #${c.parent_id}` : "Kategori utama"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Ubah ${c.category}`}
                        onClick={() => openEdit(c)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${c.category}`}
                        disabled={deleting}
                        onClick={() => handleDelete(c)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table view */}
        {!isError && categories.length > 0 && view === "table" && (
          <div className={`overflow-x-auto ${isFetching ? "opacity-60 transition" : ""}`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Parent</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {categories.map((c: CategoryData) => {
                  const active = isActiveStatus(c.status);
                  return (
                    <tr key={c.id} className="transition hover:bg-blue-50/40">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                            <Tags className="h-5 w-5" />
                          </div>
                          <span className="font-semibold text-gray-800">{c.category}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 text-gray-600">
                          <Tags className="h-4 w-4 text-gray-400" />
                          {c.parent_id != null ? `#${c.parent_id}` : "Kategori utama"}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={
                            active
                              ? "inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600"
                              : "inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600"
                          }
                        >
                          <span
                            className={
                              active
                                ? "h-1.5 w-1.5 rounded-full bg-blue-600"
                                : "h-1.5 w-1.5 rounded-full bg-gray-400"
                            }
                          />
                          {statusLabel(c.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            aria-label={`Ubah ${c.category}`}
                            onClick={() => openEdit(c)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${c.category}`}
                            disabled={deleting}
                            onClick={() => handleDelete(c)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 p-6 sm:flex-row">
          <p className="text-sm text-gray-500">
            Menampilkan <span className="font-semibold text-gray-800">{from}–{to}</span> dari{" "}
            <span className="font-semibold text-gray-800">{totalItems}</span> kategori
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

      {/* Modal Tambah / Ubah Kategori */}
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
            {/* Header */}
            <div className="flex items-start justify-between px-6 pb-4 pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
                  <Tags className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    {editingId !== null ? "Ubah Kategori" : "Kategori Baru"}
                  </h3>
                  <p className="text-sm text-gray-500">Isi data kategori di bawah ini</p>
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

            {/* Fields */}
            <div className="space-y-5 px-6 pb-2">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="category" className="mb-1 block text-sm font-medium text-gray-700">
                  Nama Kategori
                </label>
                <div className="relative">
                  <Tags className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="category"
                    type="text"
                    required
                    value={form.category}
                    onChange={(e) => updateForm({ category: e.target.value })}
                    placeholder="Contoh: Minuman"
                    className={inputClass}
                  />
                </div>
              </div>
              
              <div>
                <label htmlFor="parent_id" className="mb-1 block text-sm font-medium text-gray-700">
                  Parent Category ID (opsional)
                </label>
                <div className="relative">
                  <Tags className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="parent_id"
                    type="number"
                    min={1}
                    value={form.parent_id}
                    onChange={(e) => updateForm({ parent_id: e.target.value })}
                    placeholder="Kosongkan untuk kategori utama"
                    className={inputClass}
                  />
                </div>
                <p className="mt-1 text-xs text-gray-400">
                  Isi ID kategori induk untuk menjadikan ini subkategori.
                </p>
              </div>

              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">Status</p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                  {STATUSES.map((s: { value: string; label: string }) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => updateForm({ status: s.value })}
                      className={
                        form.status === s.value
                          ? "rounded-lg bg-white py-2 text-sm font-semibold text-blue-600 shadow-sm"
                          : "rounded-lg py-2 text-sm font-medium text-gray-500 transition hover:text-gray-800"
                      }
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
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
                {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                {isSaving ? "Menyimpan..." : editingId !== null ? "Simpan Perubahan" : "Simpan Kategori"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}