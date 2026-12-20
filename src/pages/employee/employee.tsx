import { useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LayoutGrid,
  List,
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  X,
  User,
  Phone,
  Mail,
  Briefcase,
  CalendarDays,
  Loader2,
  Hash,
  MapPin,
  Wallet,
  Lock,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useEmployee } from "../../hooks/employee_hook";
import type { Employee as EmployeeType } from "../../types/dto_employee";
import { roleLabel } from "../../utils/roles";

type Status = "Aktif" | "Nonaktif";

// Peran karyawan di toko (harus sama dengan validasi backend:
// MANAGER, CASHIER, EMPLOYEE).
const STORE_ROLES = ["MANAGER", "CASHIER", "EMPLOYEE"] as const;
const roles: string[] = [...STORE_ROLES];
const statusFilters = ["Semua", "Aktif", "Nonaktif"];

const roleBadge: Record<string, string> = {
  MANAGER: "bg-blue-50 text-blue-600",
  CASHIER: "bg-emerald-50 text-emerald-600",
  EMPLOYEE: "bg-violet-50 text-violet-600",
};

// hire_date: "YYYY-MM-DD" (jaga-jaga jika ada bagian waktu)
const formatDate = (iso?: string | null) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "-";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const statusOf = (e: EmployeeType): Status => (e.is_active ? "Aktif" : "Nonaktif");

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

function RoleBadge({ role }: { role: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        roleBadge[role] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {roleLabel(role) || "-"}
    </span>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const active = status === "Aktif";
  return (
    <span
      className={
        active
          ? "inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600"
          : "inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600"
      }
    >
      <span className={active ? "h-1.5 w-1.5 rounded-full bg-blue-600" : "h-1.5 w-1.5 rounded-full bg-gray-400"} />
      {status}
    </span>
  );
}

export default function Employee() {
  const {
    employees,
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
  } = useEmployee();

  const [statusFilter, setStatusFilter] = useState("Semua");
  const [roleFilter, setRoleFilter] = useState("Semua");

  // Filter status & peran dilakukan di halaman yang sedang tampil
  const pageItems = employees.filter(
    (e) =>
      (statusFilter === "Semua" || statusOf(e) === statusFilter) &&
      (roleFilter === "Semua" || e.role === roleFilter)
  );

  // Ringkasan (dihitung dari halaman yang sedang tampil, kecuali total)
  const activeCount = employees.filter((e) => e.is_active).length;
  const stats = [
    { label: "Total Karyawan", value: totalItems, icon: Users, featured: true },
    { label: "Aktif", value: activeCount, icon: UserCheck },
    { label: "Nonaktif", value: employees.length - activeCount, icon: UserX },
    { label: "Manajer", value: employees.filter((e) => e.role === "MANAGER").length, icon: ShieldCheck },
  ];

  // Pastikan role karyawan yang sedang diedit tetap muncul di dropdown
  const roleOptions = form.role && !roles.includes(form.role) ? [form.role, ...roles] : roles;

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Karyawan</h1>
          <p className="text-sm text-gray-500">Kelola data karyawan dan peran mereka di kasir</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          Karyawan Baru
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
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Semua Karyawan</h2>
              <p className="text-sm text-gray-500">{totalItems} karyawan ditemukan</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[200px] flex-1 lg:w-64 lg:flex-none">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Cari nama, telepon, atau email"
                  className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Filter peran */}
              <div className="relative">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="appearance-none rounded-xl border border-transparent bg-gray-100 py-2.5 pl-4 pr-10 text-sm text-gray-700 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <option value="Semua">Semua peran</option>
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {roleLabel(r)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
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

          {/* Filter status */}
          <div className="flex flex-wrap items-center gap-2">
            {statusFilters.map((f) => {
              const count =
                f === "Semua" ? employees.length : employees.filter((e) => statusOf(e) === f).length;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={
                    statusFilter === f
                      ? "flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-200"
                      : "flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2 text-xs font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                  }
                >
                  {f}
                  <span
                    className={
                      statusFilter === f
                        ? "rounded-full bg-white/20 px-1.5 text-[10px] font-semibold"
                        : "rounded-full bg-white px-1.5 text-[10px] font-semibold text-gray-500"
                    }
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center gap-2 px-6 pb-12 pt-4 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            Memuat data karyawan...
          </div>
        )}

        {/* Error */}
        {isError && !isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <p className="font-semibold text-gray-800">Gagal memuat data karyawan</p>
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
            <p className="mt-4 font-semibold text-gray-800">Karyawan tidak ditemukan</p>
            <p className="text-sm text-gray-500">Coba ubah kata kunci, peran, atau filter status.</p>
          </div>
        )}

        {/* Card view */}
        {!isLoading && !isError && pageItems.length > 0 && view === "card" && (
          <div className="grid grid-cols-1 gap-4 px-6 pb-6 sm:grid-cols-4 xl:grid-cols-4">
            {pageItems.map((emp) => (
              <div
                key={emp.id}
                className="group rounded-3xl border border-gray-100 bg-white p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
              >
                {/* Avatar area */}
                <div
                  className={
                    emp.is_active
                      ? "relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-blue-50 to-white"
                      : "relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-gray-100 via-gray-50 to-white"
                  }
                >
                  <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-200/40" />
                  <div className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-blue-200/30" />
                  <div
                    className={
                      emp.is_active
                        ? "relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-xl font-bold text-white shadow-lg shadow-blue-200 transition duration-300 group-hover:scale-110"
                        : "relative flex h-16 w-16 items-center justify-center rounded-full bg-gray-300 text-xl font-bold text-white"
                    }
                  >
                    {initials(emp.full_name)}
                  </div>
                  <div className="absolute left-2 top-2">
                    <StatusBadge status={statusOf(emp)} />
                  </div>
                </div>

                {/* Body */}
                <div className="mt-3 px-1 pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-gray-800">{emp.full_name}</p>
                    <RoleBadge role={emp.role} />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-gray-500">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {emp.phone}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-500">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {emp.email}
                  </p>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs text-gray-400">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Sejak {formatDate(emp.hire_date)}
                    </p>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Ubah ${emp.full_name}`}
                        onClick={() => openEdit(emp)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${emp.full_name}`}
                        disabled={deleting}
                        onClick={() => handleDelete(emp)}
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
        {!isLoading && !isError && pageItems.length > 0 && view === "table" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Karyawan</th>
                  <th className="px-4 py-3 font-semibold">Peran</th>
                  <th className="px-4 py-3 font-semibold">Kontak</th>
                  <th className="px-4 py-3 font-semibold">Bergabung</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageItems.map((emp) => (
                  <tr key={emp.id} className="transition hover:bg-blue-50/40">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-sm font-bold text-white">
                          {initials(emp.full_name)}
                        </div>
                        <span className="font-semibold text-gray-800">{emp.full_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <RoleBadge role={emp.role} />
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-gray-700">{emp.phone}</p>
                      <p className="text-xs text-gray-400">{emp.email}</p>
                    </td>
                    <td className="px-4 py-4 text-gray-600">{formatDate(emp.hire_date)}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={statusOf(emp)} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Ubah ${emp.full_name}`}
                          onClick={() => openEdit(emp)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${emp.full_name}`}
                          disabled={deleting}
                          onClick={() => handleDelete(emp)}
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
            dari <span className="font-semibold text-gray-800">{totalItems}</span> karyawan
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

      {/* Modal Tambah / Ubah Karyawan */}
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
                    {editingId !== null ? "Ubah Karyawan" : "Karyawan Baru"}
                  </h3>
                  <p className="text-sm text-gray-500">Isi data karyawan di bawah ini</p>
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
              <div>
                <label htmlFor="full_name" className="mb-1 block text-sm font-medium text-gray-700">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="full_name"
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => updateForm({ full_name: e.target.value })}
                    placeholder="Contoh: Agus Setiawan"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="employee_code" className="mb-1 block text-sm font-medium text-gray-700">
                    Kode Karyawan
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="employee_code"
                      type="text"
                      required
                      value={form.employee_code}
                      onChange={(e) => updateForm({ employee_code: e.target.value })}
                      placeholder="EMP-001"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="position" className="mb-1 block text-sm font-medium text-gray-700">
                    Jabatan
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="position"
                      type="text"
                      required
                      value={form.position}
                      onChange={(e) => updateForm({ position: e.target.value })}
                      placeholder="Kasir Senior"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="role" className="mb-1 block text-sm font-medium text-gray-700">
                    Peran
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <select
                      id="role"
                      required
                      value={form.role}
                      onChange={(e) => updateForm({ role: e.target.value })}
                      className={`${inputClass} appearance-none bg-white`}
                    >
                      <option value="" disabled>
                        Pilih peran
                      </option>
                      {roleOptions.map((r) => (
                        <option key={r} value={r}>
                          {roleLabel(r)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  </div>
                </div>

                <div>
                  <label htmlFor="hire_date" className="mb-1 block text-sm font-medium text-gray-700">
                    Tanggal Bergabung
                  </label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="hire_date"
                      type="date"
                      required
                      value={form.hire_date}
                      onChange={(e) => updateForm({ hire_date: e.target.value })}
                      className={inputClass}
                    />
                  </div>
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
                    required
                    value={form.email}
                    onChange={(e) => updateForm({ email: e.target.value })}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">
                  {editingId !== null ? "Password Baru (opsional)" : "Password Login"}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required={editingId === null}
                    minLength={6}
                    value={form.password}
                    onChange={(e) => updateForm({ password: e.target.value })}
                    placeholder={
                      editingId !== null ? "Kosongkan bila tidak diubah" : "Minimal 6 karakter"
                    }
                    className={inputClass}
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Dipakai karyawan untuk login dan hanya melihat data tokonya.
                </p>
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
                    required
                    value={form.address}
                    onChange={(e) => updateForm({ address: e.target.value })}
                    placeholder="Jl. Contoh No. 1, Medan"
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="salary" className="mb-1 block text-sm font-medium text-gray-700">
                  Gaji
                </label>
                <div className="relative">
                  <Wallet className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="salary"
                    type="number"
                    min={0}
                    required
                    value={form.salary}
                    onChange={(e) => updateForm({ salary: e.target.value })}
                    placeholder="3000000"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">Status</p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                  {(["Aktif", "Nonaktif"] as Status[]).map((s) => {
                    const selected = (s === "Aktif") === form.is_active;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => updateForm({ is_active: s === "Aktif" })}
                        className={
                          selected
                            ? "rounded-lg bg-white py-2 text-sm font-semibold text-blue-600 shadow-sm"
                            : "rounded-lg py-2 text-sm font-medium text-gray-500 transition hover:text-gray-800"
                        }
                      >
                        {s}
                      </button>
                    );
                  })}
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
                {editingId !== null ? "Simpan Perubahan" : "Simpan Karyawan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}