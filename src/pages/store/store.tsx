import { useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Store as StoreIcon,
  Layers,
  FileText,
  X,
  MapPin,
  Phone,
  User,
  Image as ImageIcon,
  CalendarDays,
  Loader2,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useStore } from "../../hooks/store_hook";
import { formatDate } from "../../utils/formatDate";

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

// Logo toko dengan fallback ikon jika URL gagal dimuat
function StoreLogo({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`${className} flex items-center justify-center bg-gradient-to-br from-blue-600 to-blue-500 text-white`}>
        <StoreIcon className="h-1/2 w-1/2" />
      </div>
    );
  }
  return <img src={src} alt={alt} onError={() => setFailed(true)} className={`${className} object-cover`} />;
}

export default function StorePage() {
  const {
    stores,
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
  } = useStore();

  const stats = [
    { label: "Total Toko", value: totalItems, icon: StoreIcon, featured: true },
    { label: "Tampil di Halaman Ini", value: stores.length, icon: Layers },
    { label: "Halaman", value: `${currentPage} / ${totalPages}`, icon: FileText },
  ];

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Toko</h1>
          <p className="text-sm text-gray-500">Kelola data toko, alamat, dan kontak</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          Toko Baru
        </button>
      </div>

      {/* Ringkasan */}
      <div className="hidden grid-cols-3 gap-4 sm:grid">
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
              <div>
                <p className={featured ? "text-sm text-blue-100" : "text-sm text-gray-500"}>{label}</p>
                <p className={featured ? "text-2xl font-bold" : "text-2xl font-bold text-gray-900"}>{value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* List card */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        {/* Toolbar */}
        <div className="p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Semua Toko</h2>
              <p className="flex items-center gap-2 text-sm text-gray-500">
                {totalItems} toko terdaftar
                {isFetching && !isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[200px] flex-1 lg:w-64 lg:flex-none">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Cari nama, alamat, atau telepon"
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

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center gap-2 px-6 pb-12 pt-4 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            Memuat data toko...
          </div>
        )}

        {/* Error */}
        {isError && !isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <p className="font-semibold text-gray-800">Gagal memuat data toko</p>
            <p className="text-sm text-gray-500">Periksa koneksi atau coba lagi.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !isError && stores.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
              <StoreIcon className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Toko tidak ditemukan</p>
            <p className="text-sm text-gray-500">Coba ubah kata kunci pencarian atau tambah toko baru.</p>
          </div>
        )}

        {/* Card view */}
        {!isLoading && !isError && stores.length > 0 && view === "card" && (
          <div className="grid grid-cols-1 gap-4 px-6 pb-6 sm:grid-cols-4 xl:grid-cols-4">
            {stores.map((s) => (
              <div
                key={s.id}
                className="group rounded-3xl border border-gray-100 bg-white p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
              >
                {/* Logo area */}
                <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-blue-50 to-white">
                  <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-200/40" />
                  <div className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-blue-200/30" />
                  <StoreLogo
                    src={s.logo_store}
                    alt={s.name_store}
                    className="relative h-16 w-16 rounded-full shadow-lg shadow-blue-200 transition duration-300 group-hover:scale-110"
                  />
                </div>

                {/* Body */}
                <div className="mt-3 px-1 pb-1">
                  <p className="truncate font-semibold text-gray-800">{s.name_store}</p>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-gray-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {s.addres_store}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-500">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {s.number_store}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-500">
                    <User className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    Owner #{s.owner_id}
                  </p>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs text-gray-400">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(s.created_at)}
                    </p>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Ubah ${s.name_store}`}
                        onClick={() => openEdit(s)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${s.name_store}`}
                        disabled={deleting}
                        onClick={() => handleDelete(s)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Table view */}
        {!isLoading && !isError && stores.length > 0 && view === "table" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Toko</th>
                  <th className="px-4 py-3 font-semibold">Alamat</th>
                  <th className="px-4 py-3 font-semibold">Telepon</th>
                  <th className="px-4 py-3 font-semibold">Owner</th>
                  <th className="px-4 py-3 font-semibold">Dibuat</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stores.map((s) => (
                  <tr key={s.id} className="transition hover:bg-blue-50/40">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <StoreLogo src={s.logo_store} alt={s.name_store} className="h-11 w-11 shrink-0 rounded-xl" />
                        <p className="font-semibold text-gray-800">{s.name_store}</p>
                      </div>
                    </td>
                    <td className="max-w-[260px] px-4 py-4 text-gray-600">
                      <p className="truncate">{s.addres_store}</p>
                    </td>
                    <td className="px-4 py-4 text-gray-600">{s.number_store}</td>
                    <td className="px-4 py-4 text-gray-600">#{s.owner_id}</td>
                    <td className="px-4 py-4 text-gray-600">{formatDate(s.created_at)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Ubah ${s.name_store}`}
                          onClick={() => openEdit(s)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${s.name_store}`}
                          disabled={deleting}
                          onClick={() => handleDelete(s)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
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
            dari <span className="font-semibold text-gray-800">{totalItems}</span> toko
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

      {/* Modal Tambah / Ubah Toko */}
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
                  <StoreIcon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    {editingId !== null ? "Ubah Toko" : "Toko Baru"}
                  </h3>
                  <p className="text-sm text-gray-500">Isi data toko di bawah ini</p>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                <label htmlFor="name_store" className="mb-1 block text-sm font-medium text-gray-700">
                  Nama Toko
                </label>
                <div className="relative">
                  <StoreIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="name_store"
                    type="text"
                    required
                    value={form.name_store}
                    onChange={(e) => updateForm({ name_store: e.target.value })}
                    placeholder="Contoh: Toko Sinar Jaya"
                    className={inputClass}
                  />
                </div>
              </div>
                <div>
                  <label htmlFor="number_store" className="mb-1 block text-sm font-medium text-gray-700">
                    No. Telepon
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="number_store"
                      type="tel"
                      required
                      value={form.number_store}
                      onChange={(e) => updateForm({ number_store: e.target.value })}
                      placeholder="0821xxxxxxx"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="addres_store" className="mb-1 block text-sm font-medium text-gray-700">
                  Alamat
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                  <textarea
                    id="addres_store"
                    rows={2}
                    required
                    value={form.addres_store}
                    onChange={(e) => updateForm({ addres_store: e.target.value })}
                    placeholder="Jl. Contoh No. 1, Medan"
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="logo_store" className="mb-1 block text-sm font-medium text-gray-700">
                  URL Logo
                </label>
                <div className="relative">
                  <ImageIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="logo_store"
                    type="url"
                    value={form.logo_store}
                    onChange={(e) => updateForm({ logo_store: e.target.value })}
                    placeholder="https://example.com/logo.webp"
                    className={inputClass}
                  />
                </div>
              </div>

              {formError && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{formError}</p>
              )}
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
                className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-60"
              >
                {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                {editingId !== null ? "Simpan Perubahan" : "Simpan Toko"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}