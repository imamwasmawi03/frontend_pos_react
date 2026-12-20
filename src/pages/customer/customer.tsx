import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Users,
  UserCheck,
  Star,
  Wallet,
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Hash,
  Calendar,
  CreditCard,
  Loader2,
  Crown,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import type { Customer as CustomerData } from "../../types/dto_customer";
import {
  useCustomer,
  GENDERS,
  isActiveValue,
} from "../../hooks/customer_hook"; // sesuaikan path hook
const rupiah = (n: number | string) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        active ? "bg-blue-50 text-blue-600" : "bg-gray-100 text-gray-600"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-blue-600" : "bg-gray-400"}`} />
      {active ? "Aktif" : "Nonaktif"}
    </span>
  );
}

export default function Customer() {
  const {
    customers,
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
  } = useCustomer();

  // Ringkasan: Total Pelanggan dari server, sisanya dihitung dari data halaman ini
  const activeCount = customers.filter((c: CustomerData) => isActiveValue(c.is_active)).length;
  const totalPoints = customers.reduce(
    (sum: number, c: CustomerData) => sum + (Number(c.points) || 0),
    0,
  );
  const totalBalance = customers.reduce(
    (sum: number, c: CustomerData) => sum + (Number(c.balance) || 0),
    0,
  );
  const stats = [
    { label: "Total Pelanggan", value: totalItems, icon: Users, featured: true },
    { label: "Pelanggan Aktif", value: activeCount, icon: UserCheck },
    { label: "Total Poin", value: totalPoints.toLocaleString("id-ID"), icon: Star },
    { label: "Total Saldo", value: rupiah(totalBalance), icon: Wallet },
  ];

  const showEmpty = !isLoading && !isError && customers.length === 0;

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Pelanggan</h1>
          <p className="text-sm text-gray-500">Kelola data pelanggan dan riwayat belanja mereka</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          Pelanggan Baru
        </button>
      </div>

      {/* Ringkasan */}
      <div className="hidden grid-cols-4 gap-4 sm:grid xl:grid-cols-4">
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
                <p
                  className={
                    featured ? "truncate text-2xl font-bold" : "truncate text-2xl font-bold text-gray-900"
                  }
                >
                  {value}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* List card */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        {/* Toolbar */}
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Semua Pelanggan</h2>
              <p className="text-sm text-gray-500">{totalItems} pelanggan ditemukan</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative flex-1 sm:w-72 sm:flex-none">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Cari nama, telepon, atau email"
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
            <p className="mt-4 text-sm text-gray-500">Memuat data pelanggan...</p>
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
              <Users className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Pelanggan tidak ditemukan</p>
            <p className="text-sm text-gray-500">Coba ubah kata kunci pencarian.</p>
          </div>
        )}

        {/* Card view */}
        {!isError && customers.length > 0 && view === "card" && (
          <div
            className={`grid grid-cols-1 gap-4 px-6 pb-6 sm:grid-cols-4 xl:grid-cols-4 ${
              isFetching ? "opacity-60 transition" : ""
            }`}
          >
            {customers.map((c: CustomerData) => (
              <div
                key={c.id}
                className="group rounded-3xl border border-gray-100 bg-white p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
              >
                {/* Avatar area */}
                <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-blue-50 to-white">
                  <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-200/40" />
                  <div className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-blue-200/30" />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-xl font-bold text-white shadow-lg shadow-blue-200 transition duration-300 group-hover:scale-110">
                    {initials(c.name)}
                  </div>
                  <div className="absolute left-2 top-2">
                    <StatusBadge active={isActiveValue(c.is_active)} />
                  </div>
                </div>

                {/* Body */}
                <div className="mt-3 px-1 pb-1">
                  <p className="flex items-center gap-1.5 truncate font-semibold text-gray-800">
                    <span className="truncate">{c.name}</span>
                    {c.is_member && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600">
                        <Crown className="h-2.5 w-2.5" />
                        Member
                      </span>
                    )}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-gray-500">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {c.phone || "-"}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-500">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {c.email || "-"}
                  </p>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-gray-900">{rupiah(c.balance)}</p>
                      <p className="text-xs text-gray-400">{Number(c.points) || 0} poin</p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Ubah ${c.name}`}
                        onClick={() => openEdit(c)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${c.name}`}
                        disabled={deleting}
                        onClick={() => handleDelete(c)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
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
        {!isError && customers.length > 0 && view === "table" && (
          <div className={`overflow-x-auto ${isFetching ? "opacity-60 transition" : ""}`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Pelanggan</th>
                  <th className="px-4 py-3 font-semibold">Kontak</th>
                  <th className="px-4 py-3 font-semibold">Alamat</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Poin</th>
                  <th className="px-4 py-3 font-semibold">Saldo</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.map((c: CustomerData) => (
                  <tr key={c.id} className="transition hover:bg-blue-50/40">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-sm font-bold text-white">
                          {initials(c.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-semibold text-gray-800">
                            <span className="truncate">{c.name}</span>
                            {c.is_member && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600">
                                <Crown className="h-2.5 w-2.5" />
                                Member
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-400">{c.customer_code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-gray-700">{c.phone || "-"}</p>
                      <p className="text-xs text-gray-400">{c.email || "-"}</p>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-4 text-gray-600">{c.address || "-"}</td>
                    <td className="px-4 py-4">
                      <StatusBadge active={isActiveValue(c.is_active)} />
                    </td>
                    <td className="px-4 py-4 text-gray-600">{Number(c.points) || 0}</td>
                    <td className="px-4 py-4 font-semibold text-gray-800">{rupiah(c.balance)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Ubah ${c.name}`}
                          onClick={() => openEdit(c)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${c.name}`}
                          disabled={deleting}
                          onClick={() => handleDelete(c)}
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
            dari <span className="font-semibold text-gray-800">{totalItems}</span> pelanggan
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

      {/* Modal Tambah / Ubah Pelanggan */}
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
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    {editingId !== null ? "Ubah Pelanggan" : "Pelanggan Baru"}
                  </h3>
                  <p className="text-sm text-gray-500">Isi data pelanggan di bawah ini</p>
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

              <div className="grid grid-cols-1 gap-4">
                {/* <div>
                  <label htmlFor="store_id" className="mb-1 block text-sm font-medium text-gray-700">
                    Store ID
                  </label>
                  <div className="relative">
                    <Store className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="store_id"
                      type="number"
                      min={1}
                      required
                      value={form.store_id}
                      onChange={(e) => updateForm({ store_id: e.target.value })}
                      placeholder="1"
                      className={inputClass}
                    />
                  </div>
                </div> */}

                <div>
                  <label htmlFor="customer_code" className="mb-1 block text-sm font-medium text-gray-700">
                    Kode Pelanggan
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="customer_code"
                      type="text"
                      required
                      value={form.customer_code}
                      onChange={(e) => updateForm({ customer_code: e.target.value })}
                      placeholder="CUST-001"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => updateForm({ name: e.target.value })}
                    placeholder="Contoh: Budi Santoso"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="mb-1 block text-sm font-medium text-gray-700">
                  No. Telepon
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => updateForm({ phone: e.target.value })}
                    placeholder="0812-3456-7890"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateForm({ email: e.target.value })}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="address" className="mb-1 block text-sm font-medium text-gray-700">
                  Alamat
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                  <textarea
                    id="address"
                    rows={2}
                    value={form.address}
                    onChange={(e) => updateForm({ address: e.target.value })}
                    placeholder="Jl. Contoh No. 1, Medan"
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="date_of_birth" className="mb-1 block text-sm font-medium text-gray-700">
                  Tanggal Lahir
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="date_of_birth"
                    type="date"
                    value={form.date_of_birth}
                    onChange={(e) => updateForm({ date_of_birth: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">Jenis Kelamin</p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                  {GENDERS.map((g: { value: string; label: string }) => (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => updateForm({ gender: g.value })}
                      className={
                        form.gender === g.value
                          ? "rounded-lg bg-white py-2 text-sm font-semibold text-blue-600 shadow-sm"
                          : "rounded-lg py-2 text-sm font-medium text-gray-500 transition hover:text-gray-800"
                      }
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label htmlFor="balance" className="mb-1 block text-sm font-medium text-gray-700">
                    Saldo
                  </label>
                  <div className="relative">
                    <Wallet className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="balance"
                      type="number"
                      min={0}
                      step="any"
                      value={form.balance}
                      onChange={(e) => updateForm({ balance: e.target.value })}
                      placeholder="0"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="credit_limit" className="mb-1 block text-sm font-medium text-gray-700">
                  Batas Kredit
                </label>
                <div className="relative">
                  <CreditCard className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="credit_limit"
                    type="number"
                    min={0}
                    step="any"
                    value={form.credit_limit}
                    onChange={(e) => updateForm({ credit_limit: e.target.value })}
                    placeholder="0"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Member */}
              <div className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 text-amber-600">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">Member</p>
                      <p className="text-xs text-gray-500">
                        Dapat diskon otomatis sesuai tingkat saat checkout.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.is_member}
                    aria-label="Status member"
                    onClick={() =>
                      updateForm({
                        is_member: !form.is_member,
                        // Nomor keanggotaan dibuat otomatis oleh backend.
                        membership_tier_id: "",
                      })
                    }
                    className={
                      form.is_member
                        ? "relative h-6 w-11 shrink-0 rounded-full bg-blue-600 transition"
                        : "relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition"
                    }
                  >
                    <span
                      className={
                        form.is_member
                          ? "absolute left-0.5 top-0.5 h-5 w-5 translate-x-5 rounded-full bg-white shadow transition"
                          : "absolute left-0.5 top-0.5 h-5 w-5 translate-x-0 rounded-full bg-white shadow transition"
                      }
                    />
                  </button>
                </div>

                {form.is_member && (
                  <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-500">
                    Pelanggan ini tersimpan sebagai member. Nomor keanggotaan dibuat otomatis
                    dan saldo point dikelola di halaman Point.
                  </p>
                )}
              </div>

              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">Status</p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                  {[
                    { value: true, label: "Aktif" },
                    { value: false, label: "Nonaktif" },
                  ].map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => updateForm({ is_active: s.value })}
                      className={
                        form.is_active === s.value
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
                {isSaving ? "Menyimpan..." : editingId !== null ? "Simpan Perubahan" : "Simpan Pelanggan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}