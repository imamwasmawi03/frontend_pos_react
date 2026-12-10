import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarCheck,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  CalendarDays,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useStoreId } from "../../context/StoreContext";
import { useSession } from "../../context/SessionContext";
import {
  useCheckInMutation,
  useCheckOutMutation,
  useCreateAttendanceMutation,
  useDeleteAttendanceMutation,
  useGetAttendancesQuery,
  useUpdateAttendanceMutation,
} from "../../features/attendance/attendanceApi";
import { useGetEmployeesQuery } from "../../features/employee/employeeApi";
import {
  ATTENDANCE_STATUS_LABEL,
  ATTENDANCE_STATUS_OPTIONS,
  type Attendance,
  type AttendanceStatus,
} from "../../types/dto_attendance";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";

const PAGE_SIZE = 10;

const pad = (n: number) => String(n).padStart(2, "0");

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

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

const formatTime = (value: string | null) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
};

const errorMessage = (err: unknown, fallback: string) => {
  const e = err as { data?: { message?: string } };
  return e?.data?.message ?? fallback;
};

const statusClass = (status: string) => {
  switch (status) {
    case "PRESENT":
      return "bg-emerald-50 text-emerald-700";
    case "LATE":
      return "bg-amber-50 text-amber-700";
    case "PERMISSION":
      return "bg-blue-50 text-blue-700";
    case "SICK":
      return "bg-purple-50 text-purple-700";
    default:
      return "bg-red-50 text-red-700";
  }
};

interface FormState {
  employee_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  notes: string;
}

const emptyForm = (): FormState => ({
  employee_id: "",
  attendance_date: todayStr(),
  status: "PRESENT",
  notes: "",
});

export default function AttendancePage() {
  const { storeId } = useStoreId();
  const { role, userId } = useSession();
  // Selain owner/super admin, presensi dibatasi ke data milik akun sendiri.
  const isFullViewer = role === "OWNER" || role === "SUPER_ADMIN";
  const canManage = role === "OWNER" || role === "MANAGER" || role === "CASHIER";
  const canPickOthers = isFullViewer;

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Attendance | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const listParams = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      store_id: storeId ?? undefined,
      status: statusFilter || undefined,
      start_date: dateFilter || undefined,
      end_date: dateFilter || undefined,
    }),
    [page, storeId, statusFilter, dateFilter]
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetAttendancesQuery(listParams, { skip: !storeId });

  const todayParams = useMemo(
    () => ({
      page: 1,
      page_size: 1,
      store_id: storeId ?? undefined,
      start_date: todayStr(),
      end_date: todayStr(),
    }),
    [storeId]
  );

  const { data: todayData } = useGetAttendancesQuery(todayParams, {
    skip: !storeId || isFullViewer,
  });

  const { data: employeeData } = useGetEmployeesQuery(
    { page: 1, page_size: 100, store_id: storeId ?? undefined },
    { skip: !storeId || !canManage }
  );

  const [createAttendance, { isLoading: isCreating }] = useCreateAttendanceMutation();
  const [updateAttendance, { isLoading: isUpdating }] = useUpdateAttendanceMutation();
  const [deleteAttendance] = useDeleteAttendanceMutation();
  const [checkIn, { isLoading: isCheckingIn }] = useCheckInMutation();
  const [checkOut, { isLoading: isCheckingOut }] = useCheckOutMutation();

  const rows = data?.data ?? [];
  const pagination = data?.pagination;
  const todayRecord = todayData?.data?.[0] ?? null;
  const employees = employeeData?.data ?? [];
  const saving = isCreating || isUpdating;

  // Data karyawan milik akun yang sedang login (jika terhubung).
  const myEmployee = userId
    ? employees.find((emp) => emp.user_id === userId) ?? null
    : null;

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...emptyForm(),
      // Selain owner, presensi otomatis untuk akun sendiri.
      employee_id: canPickOthers ? "" : myEmployee ? String(myEmployee.id) : "",
    });
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (item: Attendance) => {
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id),
      attendance_date: item.attendance_date,
      status: item.status as AttendanceStatus,
      notes: item.notes ?? "",
    });
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditing(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!storeId) {
      setFormError("Pilih toko terlebih dahulu.");
      return;
    }
    if (!editing && !form.employee_id) {
      setFormError("Pilih karyawan terlebih dahulu.");
      return;
    }

    try {
      if (editing) {
        await updateAttendance({
          id: editing.id,
          data: {
            attendance_date: form.attendance_date,
            status: form.status,
            notes: form.notes || null,
          },
        }).unwrap();
      } else {
        await createAttendance({
          store_id: storeId,
          employee_id: Number(form.employee_id),
          attendance_date: form.attendance_date,
          status: form.status,
          notes: form.notes || null,
        }).unwrap();
      }
      setShowModal(false);
      setEditing(null);
      const message = editing ? "Presensi diperbarui." : "Presensi ditambahkan.";
      setFeedback(message);
      notify.success(message);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal menyimpan presensi."));
    }
  };

  const handleDelete = async (item: Attendance) => {
    const confirmed = await confirmDialog({
      title: "Hapus presensi",
      message: `Hapus presensi ${item.employee_name} tanggal ${formatDate(item.attendance_date)}?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) {
      return;
    }
    setDeletingId(item.id);
    setActionError(null);
    try {
      await deleteAttendance(item.id).unwrap();
      setFeedback("Presensi dihapus.");
      notify.success("Presensi dihapus.");
    } catch (err) {
      setActionError(errorMessage(err, "Gagal menghapus presensi."));
    } finally {
      setDeletingId(null);
    }
  };

  const handleCheckIn = async () => {
    if (!storeId) return;
    setActionError(null);
    try {
      await checkIn({ store_id: storeId }).unwrap();
      setFeedback("Absen masuk berhasil.");
      notify.success("Absen masuk berhasil.");
    } catch (err) {
      setActionError(errorMessage(err, "Gagal absen masuk."));
    }
  };

  const handleCheckOut = async () => {
    if (!storeId) return;
    setActionError(null);
    try {
      await checkOut({ store_id: storeId }).unwrap();
      setFeedback("Absen pulang berhasil.");
      notify.success("Absen pulang berhasil.");
    } catch (err) {
      setActionError(errorMessage(err, "Gagal absen pulang."));
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">
            Presensi
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {isFullViewer
              ? "Pantau dan koreksi presensi karyawan di toko."
              : "Catat absen masuk/pulang dan lihat riwayat presensi Anda sendiri."}
          </p>
        </div>

        {canManage && (
          <button
            onClick={openAdd}
            disabled={!storeId}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Presensi
          </button>
        )}
      </div>

      {!storeId && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle className="h-5 w-5" />
          Pilih toko terlebih dahulu pada menu toko di header.
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {feedback}
        </div>
      )}
      {actionError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Kartu presensi hari ini (akun sendiri, selain owner) */}
      {!isFullViewer && storeId && (
        <div className="rounded-3xl bg-white p-5 shadow-xl shadow-blue-100/60">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Presensi hari ini</p>
              <p className="mt-1 text-lg font-semibold text-gray-800">
                {formatDate(todayStr())}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  <LogIn className="h-4 w-4 text-emerald-600" />
                  Masuk: {formatTime(todayRecord?.check_in_at ?? null)}
                </span>
                <span className="flex items-center gap-1">
                  <LogOut className="h-4 w-4 text-red-500" />
                  Pulang: {formatTime(todayRecord?.check_out_at ?? null)}
                </span>
                {todayRecord && (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(todayRecord.status)}`}
                  >
                    {ATTENDANCE_STATUS_LABEL[todayRecord.status] ?? todayRecord.status}
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleCheckIn}
                disabled={Boolean(todayRecord) || isCheckingIn}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCheckingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                Absen Masuk
              </button>
              <button
                onClick={handleCheckOut}
                disabled={!todayRecord || Boolean(todayRecord?.check_out_at) || isCheckingOut}
                className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCheckingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                Absen Pulang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4 shadow-xl shadow-blue-100/60">
        <div className="relative min-w-[180px] flex-1">
          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setPage(1);
              setDateFilter(e.target.value);
            }}
            className="w-full rounded-xl border border-gray-300 py-2.5 pl-10 pr-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          <option value="">Semua status</option>
          {ATTENDANCE_STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        {(dateFilter || statusFilter) && (
          <button
            onClick={() => {
              setDateFilter("");
              setStatusFilter("");
              setPage(1);
            }}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Reset
          </button>
        )}

        <button
          onClick={() => refetch()}
          className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
        >
          {isFetching ? "Memuat..." : "Muat ulang"}
        </button>
      </div>

      {/* Tabel */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Tanggal</th>
                <th className="px-5 py-4 font-semibold">Karyawan</th>
                <th className="px-5 py-4 font-semibold">Masuk</th>
                <th className="px-5 py-4 font-semibold">Pulang</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Catatan</th>
                {canManage && <th className="px-5 py-4 text-right font-semibold">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading && (
                <tr>
                  <td colSpan={canManage ? 7 : 6} className="px-5 py-10 text-center text-gray-500">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                  </td>
                </tr>
              )}

              {!isLoading && isError && (
                <tr>
                  <td colSpan={canManage ? 7 : 6} className="px-5 py-10 text-center text-red-500">
                    Gagal memuat presensi.
                  </td>
                </tr>
              )}

              {!isLoading && !isError && rows.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 7 : 6} className="px-5 py-10 text-center text-gray-500">
                    <CalendarCheck className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                    Belum ada data presensi.
                  </td>
                </tr>
              )}

              {rows.map((item) => (
                <tr key={item.id} className="hover:bg-blue-50/40">
                  <td className="px-5 py-4 text-gray-700">{formatDate(item.attendance_date)}</td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-800">{item.employee_name}</p>
                    <p className="text-xs text-gray-500">{item.store_name}</p>
                  </td>
                  <td className="px-5 py-4 text-gray-700">{formatTime(item.check_in_at)}</td>
                  <td className="px-5 py-4 text-gray-700">{formatTime(item.check_out_at)}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(item.status)}`}
                    >
                      {ATTENDANCE_STATUS_LABEL[item.status] ?? item.status}
                    </span>
                  </td>
                  <td className="max-w-[220px] px-5 py-4 text-gray-600">
                    <span className="line-clamp-2">{item.notes || "-"}</span>
                  </td>
                  {canManage && (
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(item)}
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
                          title="Ubah presensi"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          disabled={deletingId === item.id}
                          className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                          title="Hapus presensi"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.total_pages > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-4">
            <p className="text-sm text-gray-500">
              {pagination.total_items} data · halaman {pagination.current_page} dari{" "}
              {pagination.total_pages}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.current_page <= 1}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
                disabled={pagination.current_page >= pagination.total_pages}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal tambah/ubah */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">
                {editing ? "Ubah Presensi" : "Tambah Presensi"}
              </h2>
              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Karyawan</label>
                {editing ? (
                  <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                    {editing.employee_name}
                  </div>
                ) : (
                  <select
                    value={form.employee_id}
                    onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                    disabled={!canPickOthers}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-100 disabled:text-gray-500"
                    required
                  >
                    {canPickOthers ? (
                      <>
                        <option value="">Pilih karyawan</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.full_name} ({emp.employee_code})
                          </option>
                        ))}
                      </>
                    ) : (
                      <option value={form.employee_id}>
                        {myEmployee
                          ? `${myEmployee.full_name} (${myEmployee.employee_code})`
                          : "Akun Anda"}
                      </option>
                    )}
                  </select>
                )}
                {!canPickOthers && (
                  <p className="mt-1 text-xs text-gray-400">
                    Presensi ini tercatat untuk akun Anda.
                    {!myEmployee && " Akun Anda belum terhubung ke data karyawan."}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Tanggal</label>
                  <input
                    type="date"
                    value={form.attendance_date}
                    onChange={(e) => setForm({ ...form, attendance_date: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as AttendanceStatus })
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Catatan (opsional)
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  placeholder="Contoh: izin keperluan keluarga"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
