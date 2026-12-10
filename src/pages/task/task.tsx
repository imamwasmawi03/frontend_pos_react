import { useMemo, useState, type FormEvent } from "react";
import {
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  UserRound,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useStoreId } from "../../context/StoreContext";
import { useSession } from "../../context/SessionContext";
import {
  useCreateDailyTaskMutation,
  useDeleteDailyTaskMutation,
  useGetDailyTasksQuery,
  useUpdateDailyTaskMutation,
  useUpdateDailyTaskStatusMutation,
} from "../../features/daily_task/dailyTaskApi";
import { useGetEmployeesQuery } from "../../features/employee/employeeApi";
import {
  DAILY_TASK_STATUS_LABEL,
  DAILY_TASK_STATUS_OPTIONS,
  type DailyTask,
} from "../../types/dto_daily_task";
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

const errorMessage = (err: unknown, fallback: string) => {
  const e = err as { data?: { message?: string } };
  return e?.data?.message ?? fallback;
};

const statusClass = (status: string) => {
  switch (status) {
    case "DONE":
      return "bg-emerald-50 text-emerald-700";
    case "IN_PROGRESS":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

interface FormState {
  employee_id: string;
  title: string;
  description: string;
  task_date: string;
  status: string;
}

const emptyForm = (): FormState => ({
  employee_id: "",
  title: "",
  description: "",
  task_date: todayStr(),
  status: "PENDING",
});

export default function DailyTasksPage() {
  const { storeId } = useStoreId();
  const { role, userId } = useSession();
  // Selain owner/super admin, user hanya melihat & mengelola tugasnya sendiri
  // (dan tugas bersama). Owner boleh membuat tupoksi untuk karyawan lain.
  const isFullViewer = role === "OWNER" || role === "SUPER_ADMIN";
  const canManage = role === "OWNER" || role === "MANAGER" || role === "CASHIER";
  const canAssignOthers = isFullViewer;

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DailyTask | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const listParams = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      store_id: storeId ?? undefined,
      status: statusFilter || undefined,
      task_date: dateFilter || undefined,
    }),
    [page, storeId, statusFilter, dateFilter]
  );

  const { data, isLoading, isFetching, isError, refetch } = useGetDailyTasksQuery(
    listParams,
    { skip: !storeId }
  );

  const { data: employeeData } = useGetEmployeesQuery(
    { page: 1, page_size: 100, store_id: storeId ?? undefined },
    { skip: !storeId || !canManage }
  );

  const [createTask, { isLoading: isCreating }] = useCreateDailyTaskMutation();
  const [updateTask, { isLoading: isUpdating }] = useUpdateDailyTaskMutation();
  const [updateStatus] = useUpdateDailyTaskStatusMutation();
  const [deleteTask] = useDeleteDailyTaskMutation();

  const rows = data?.data ?? [];
  const pagination = data?.pagination;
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
      // Selain owner, tugas otomatis ditugaskan ke akun sendiri.
      employee_id: canAssignOthers ? "" : myEmployee ? String(myEmployee.id) : "",
    });
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (item: DailyTask) => {
    setEditing(item);
    setForm({
      employee_id: item.employee_id ? String(item.employee_id) : "",
      title: item.title,
      description: item.description ?? "",
      task_date: item.task_date,
      status: item.status,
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
    if (!form.title.trim()) {
      setFormError("Judul tugas wajib diisi.");
      return;
    }

    const assignee = form.employee_id ? Number(form.employee_id) : null;

    try {
      if (editing) {
        await updateTask({
          id: editing.id,
          data: {
            employee_id: assignee,
            title: form.title.trim(),
            description: form.description || null,
            task_date: form.task_date,
            status: form.status,
          },
        }).unwrap();
      } else {
        await createTask({
          store_id: storeId,
          employee_id: assignee,
          title: form.title.trim(),
          description: form.description || null,
          task_date: form.task_date,
          status: form.status,
        }).unwrap();
      }
      setShowModal(false);
      setEditing(null);
      const message = editing ? "Tugas diperbarui." : "Tugas ditambahkan.";
      setFeedback(message);
      notify.success(message);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal menyimpan tugas."));
    }
  };

  const handleDelete = async (item: DailyTask) => {
    const confirmed = await confirmDialog({
      title: "Hapus tugas",
      message: `Hapus tugas "${item.title}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    setDeletingId(item.id);
    setActionError(null);
    try {
      await deleteTask(item.id).unwrap();
      setFeedback("Tugas dihapus.");
      notify.success("Tugas dihapus.");
    } catch (err) {
      setActionError(errorMessage(err, "Gagal menghapus tugas."));
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (item: DailyTask, status: string) => {
    setUpdatingId(item.id);
    setActionError(null);
    try {
      await updateStatus({ id: item.id, status }).unwrap();
      setFeedback("Status tugas diperbarui.");
      notify.success("Status tugas diperbarui.");
    } catch (err) {
      setActionError(errorMessage(err, "Gagal memperbarui status tugas."));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Tugas</h1>
          <p className="mt-1 text-sm text-gray-500">
            {isFullViewer
              ? "Buat tupoksi dan pantau tugas harian seluruh karyawan di toko."
              : "Lihat dan kelola tugas harian milik Anda sendiri."}
          </p>
        </div>

        {canManage && (
          <button
            onClick={openAdd}
            disabled={!storeId}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Tugas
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
          {DAILY_TASK_STATUS_OPTIONS.map((s) => (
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

      {/* Daftar tugas */}
      <div className="space-y-3">
        {isLoading && (
          <div className="rounded-3xl bg-white p-10 text-center shadow-xl shadow-blue-100/60">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" />
          </div>
        )}

        {!isLoading && isError && (
          <div className="rounded-3xl bg-white p-10 text-center text-red-500 shadow-xl shadow-blue-100/60">
            Gagal memuat tugas.
          </div>
        )}

        {!isLoading && !isError && rows.length === 0 && (
          <div className="rounded-3xl bg-white p-10 text-center text-gray-500 shadow-xl shadow-blue-100/60">
            <ClipboardList className="mx-auto mb-2 h-8 w-8 text-gray-300" />
            Belum ada tugas.
          </div>
        )}

        {rows.map((item) => (
          <div
            key={item.id}
            className="rounded-3xl bg-white p-5 shadow-xl shadow-blue-100/60"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-gray-800">{item.title}</h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(item.status)}`}
                  >
                    {DAILY_TASK_STATUS_LABEL[item.status] ?? item.status}
                  </span>
                </div>
                {item.description && (
                  <p className="mt-2 text-sm text-gray-600">{item.description}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-4 w-4" />
                    {formatDate(item.task_date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <UserRound className="h-4 w-4" />
                    {item.employee_name ?? "Semua staf"}
                  </span>
                  <span>{item.store_name}</span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <select
                  value={item.status}
                  disabled={updatingId === item.id || !canManage}
                  onChange={(e) => handleStatusChange(item, e.target.value)}
                  className="rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-60"
                >
                  {DAILY_TASK_STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>

                {canManage && (
                  <>
                    <button
                      onClick={() => openEdit(item)}
                      className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
                      title="Ubah tugas"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      disabled={deletingId === item.id}
                      className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                      title="Hapus tugas"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {pagination && pagination.total_pages > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white px-5 py-4 shadow-xl shadow-blue-100/60">
          <p className="text-sm text-gray-500">
            {pagination.total_items} tugas · halaman {pagination.current_page} dari{" "}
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

      {/* Modal tambah/ubah */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">
                {editing ? "Ubah Tugas" : "Tambah Tugas"}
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
                <label className="mb-1 block text-sm font-medium text-gray-700">Judul</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  placeholder="Contoh: Bersihkan area kasir"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Deskripsi (opsional)
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  placeholder="Detail pekerjaan"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Tanggal</label>
                  <input
                    type="date"
                    value={form.task_date}
                    onChange={(e) => setForm({ ...form, task_date: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    {DAILY_TASK_STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Penanggung jawab
                </label>
                <select
                  value={form.employee_id}
                  onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                  disabled={!canAssignOthers}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-100 disabled:text-gray-500"
                >
                  {canAssignOthers ? (
                    <>
                      <option value="">Semua staf toko</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name} ({emp.employee_code})
                        </option>
                      ))}
                    </>
                  ) : (
                    <option value={form.employee_id}>
                      {myEmployee ? `${myEmployee.full_name} (${myEmployee.employee_code})` : "Akun Anda"}
                    </option>
                  )}
                </select>
                {!canAssignOthers && (
                  <p className="mt-1 text-xs text-gray-400">
                    Tugas ini otomatis ditugaskan ke akun Anda.
                  </p>
                )}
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
