import { useState } from "react";
import {
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Mail,
  Clock,
  LayoutGrid,
  List,
  Users,
  X,
  User,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Store,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useUser, ROLES } from "../../hooks/user_hook";
import { formatDate } from "../../utils/formatDate";
import type { User as UserType } from "../../types/dto_user";
import { parseRole, roleLabel } from "../../utils/roles";

const roleFilters = ["Semua", "Manajer", "Kasir", "Karyawan"];

const avatars = [
  "from-blue-600 to-blue-400",
  "from-blue-500 to-sky-400",
  "from-sky-500 to-blue-400",
  "from-blue-700 to-blue-500",
  "from-indigo-500 to-blue-400",
  "from-blue-600 to-cyan-400",
  "from-sky-600 to-blue-500",
  "from-blue-500 to-indigo-400",
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const isActive = (u: UserType) => u.is_active !== false;
const lastLogin = (u: UserType) => (u.last_login ? formatDate(u.last_login) : "Belum pernah login");

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={
        active
          ? "inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600"
          : "inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600"
      }
    >
      <span className={active ? "h-1.5 w-1.5 rounded-full bg-blue-600" : "h-1.5 w-1.5 rounded-full bg-gray-400"} />
      {active ? "Aktif" : "Nonaktif"}
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  return (
    <span
      className={
        parseRole(role) === "SUPER_ADMIN"
          ? "rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600"
          : "rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600"
      }
    >
      {roleLabel(role)}
    </span>
  );
}

export default function UserList() {
  const {
    users,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    isLoading,
    isError,
    isSaving,
    deleting,
    refetch,
    view,
    setView,
    showModal,
    editingId,
    form,
    formError,
    goToPage,
    updateForm,
    // openAdd,
    openEdit,
    closeModal,
    handleSubmit,
    handleDelete,
  } = useUser();

  const [roleFilter, setRoleFilter] = useState("Semua");
  const [showPassword, setShowPassword] = useState(false);

  // Filter role dilakukan di halaman yang sedang tampil
  const pageItems = users.filter((u) => roleFilter === "Semua" || roleLabel(String(u.role)) === roleFilter);

  const handleClose = () => {
    setShowPassword(false);
    closeModal();
  };

  const avatarOf = (u: UserType) => avatars[u.id % avatars.length];

  return (
    <DashboardLayout>
      <main className="min-w-0 flex-1 space-y-6">
        {/* Title */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold leading-tight text-gray-800">Daftar Pengguna</h1>
            <p className="text-sm text-gray-500">Kelola akun dan hak akses pengguna</p>
          </div>
          {/* <button
            type="button"
            onClick={openAdd}
            className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            User Baru
          </button> */}
        </div>

        {/* List card */}
        <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Semua Pengguna</h2>
              <p className="text-sm text-gray-500">{totalItems} pengguna ditemukan</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {roleFilters.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setRoleFilter(f)}
                    className={
                      roleFilter === f
                        ? "rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-200"
                        : "rounded-full bg-gray-100 px-4 py-2 text-xs font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                    }
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* View toggle */}
              <div className="flex items-center gap-1 rounded-xl bg-gray-100 p-1">
                <button
                  type="button"
                  onClick={() => setView("card")}
                  aria-label="Tampilan kartu"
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
                  onClick={() => setView("table")}
                  aria-label="Tampilan tabel"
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

          {/* Loading */}
          {isLoading && (
            <div className="flex items-center justify-center gap-2 px-6 pb-12 pt-4 text-sm text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              Memuat data user...
            </div>
          )}

          {/* Error */}
          {isError && !isLoading && (
            <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
              <p className="font-semibold text-gray-800">Gagal memuat data user</p>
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
          {!isLoading && !isError && pageItems.length === 0 && (
            <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                <Users className="h-8 w-8" />
              </div>
              <p className="mt-4 font-semibold text-gray-800">User tidak ditemukan</p>
              <p className="text-sm text-gray-500">Coba ubah kata kunci atau filter role.</p>
            </div>
          )}

          {/* Card view (desain sama seperti Employee) */}
          {!isLoading && !isError && pageItems.length > 0 && view === "card" && (
            <div className="grid grid-cols-1 gap-4 px-6 pb-6 sm:grid-cols-4 xl:grid-cols-4">
              {pageItems.map((u) => {
                const active = isActive(u);
                return (
                  <div
                    key={u.id}
                    className="group rounded-3xl border border-gray-100 bg-white p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
                  >
                    {/* Avatar area */}
                    <div
                      className={
                        active
                          ? "relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-blue-50 to-white"
                          : "relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-gray-100 via-gray-50 to-white"
                      }
                    >
                      <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-200/40" />
                      <div className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-blue-200/30" />
                      <div
                        className={
                          active
                            ? "relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-xl font-bold text-white shadow-lg shadow-blue-200 transition duration-300 group-hover:scale-110"
                            : "relative flex h-16 w-16 items-center justify-center rounded-full bg-gray-300 text-xl font-bold text-white"
                        }
                      >
                        {initials(u.name)}
                      </div>
                      <div className="absolute left-2 top-2">
                        <StatusBadge active={active} />
                      </div>
                    </div>

                    {/* Body */}
                    <div className="mt-3 px-1 pb-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-semibold text-gray-800">{u.name}</p>
                        <RoleBadge role={String(u.role)} />
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-gray-500">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                        {u.email}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-500">
                        <Store className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                        {u.store_name
                          ? `${u.store_name}${u.store_role ? ` · ${roleLabel(u.store_role)}` : ""}`
                          : "Tanpa toko"}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-500">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                        {lastLogin(u)}
                      </p>

                      <div className="mt-3 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label={`Ubah ${u.name}`}
                          onClick={() => openEdit(u)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${u.name}`}
                          disabled={deleting}
                          onClick={() => handleDelete(u)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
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
          {!isLoading && !isError && pageItems.length > 0 && view === "table" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Pengguna</th>
                    <th className="px-4 py-3 font-semibold">Peran</th>
                    <th className="px-4 py-3 font-semibold">Toko</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Terakhir Login</th>
                    <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pageItems.map((u) => (
                    <tr key={u.id} className="transition hover:bg-blue-50/40">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${avatarOf(u)} text-sm font-bold text-white shadow-md shadow-blue-100`}
                          >
                            {initials(u.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-800">{u.name}</p>
                            <p className="flex items-center gap-1.5 text-xs text-gray-400">
                              <Mail className="h-3 w-3" />
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <RoleBadge role={String(u.role)} />
                      </td>
                      <td className="px-4 py-4">
                        {u.store_name ? (
                          <div>
                            <p className="text-gray-700">{u.store_name}</p>
                            <p className="text-xs text-gray-400">
                              {u.store_role ? roleLabel(u.store_role) : "-"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge active={isActive(u)} />
                      </td>
                      <td className="px-4 py-4 text-gray-600">{lastLogin(u)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            aria-label={`Ubah ${u.name}`}
                            onClick={() => openEdit(u)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${u.name}`}
                            disabled={deleting}
                            onClick={() => handleDelete(u)}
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
              Menampilkan <span className="font-semibold text-gray-800">{from}–{to}</span> dari{" "}
              <span className="font-semibold text-gray-800">{totalItems}</span> user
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
      </main>

      {/* Modal: User Baru / Ubah User */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl shadow-blue-200/60"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-user-title"
          >
            {/* Header */}
            <div className="flex items-start justify-between p-6 pb-4">
              <div>
                <h2 id="add-user-title" className="text-lg font-semibold text-gray-800">
                  {editingId !== null ? "Ubah User" : "User Baru"}
                </h2>
                <p className="text-sm text-gray-500">
                  {editingId !== null ? "Perbarui data akun" : "Isi data untuk membuat akun baru"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
              {/* Nama */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Nama Lengkap</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    autoFocus
                    value={form.name}
                    onChange={(e) => updateForm({ name: e.target.value })}
                    placeholder="Contoh: Andi Pratama"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => updateForm({ email: e.target.value })}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
                {formError && <p className="mt-1.5 text-xs text-red-500">{formError}</p>}
              </div>

              {/* Password */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required={editingId === null}
                    minLength={6}
                    value={form.password}
                    onChange={(e) => updateForm({ password: e.target.value })}
                    placeholder={editingId !== null ? "Kosongkan jika tidak diubah" : "Minimal 6 karakter"}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Role</label>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => updateForm({ role: r })}
                      className={
                        form.role === r
                          ? "rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200"
                          : "rounded-xl bg-gray-100 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                      }
                    >
                      {roleLabel(r)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-800">Status Akun</p>
                  <p className="text-xs text-gray-500">
                    {form.is_active ? "User dapat login" : "User tidak dapat login"}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.is_active}
                  onClick={() => updateForm({ is_active: !form.is_active })}
                  className={`relative h-6 w-11 rounded-full transition ${
                    form.is_active ? "bg-blue-600" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                      form.is_active ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="h-11 flex-1 rounded-xl bg-gray-100 text-sm font-semibold text-gray-600 transition hover:bg-gray-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId !== null ? "Simpan Perubahan" : "Simpan User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}