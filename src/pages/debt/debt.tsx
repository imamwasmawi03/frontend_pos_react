import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Ban,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  HandCoins,
  Info,
  Loader2,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useSession } from "../../context/SessionContext";
import { useStoreId } from "../../context/StoreContext";
import { useDebounce } from "../../utils/useDebounce";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";
import {
  useCreateDebtMutation,
  useDeleteDebtMutation,
  useGetDebtByIdQuery,
  useGetDebtsQuery,
  useGetDebtSummaryQuery,
  useRecordDebtPaymentMutation,
  useUpdateDebtMutation,
} from "../../features/debt/debtApi";
import { useGetCustomersQuery } from "../../features/customer/customerApi";
import { useGetPaymentMethodsQuery } from "../../features/payment_method/paymentMethodApi";
import {
  DEBT_STATUS_LABEL,
  type CreateDebtDto,
  type CreateDebtPaymentDto,
  type Debt,
  type DebtStatus,
  type UpdateDebtDto,
} from "../../types/dto_debt";

const PAGE_SIZE = 10;

const rupiah = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0) || 0);

const formatDate = (value: string | null | undefined) => {
  if (!value) return "-";
  const d = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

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

const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ?? fallback;

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const STATUS_STYLE: Record<DebtStatus, string> = {
  UNPAID: "bg-rose-50 text-rose-600",
  PARTIAL: "bg-amber-50 text-amber-600",
  PAID: "bg-emerald-50 text-emerald-600",
  CANCELLED: "bg-gray-100 text-gray-500",
};

function StatusBadge({ status }: { status: DebtStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        STATUS_STYLE[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {DEBT_STATUS_LABEL[status] ?? status}
    </span>
  );
}

interface DebtForm {
  customer_id: string;
  principal_amount: string;
  due_date: string;
  installment_count: string;
  installment_amount: string;
  note: string;
  initial_payment: string;
  payment_method_id: string;
}

const emptyForm = (): DebtForm => ({
  customer_id: "",
  principal_amount: "",
  due_date: "",
  installment_count: "",
  installment_amount: "",
  note: "",
  initial_payment: "",
  payment_method_id: "CASH",
});

interface PaymentForm {
  amount: string;
  payment_method_id: string;
  reference_number: string;
  note: string;
  paid_at: string;
}

const emptyPaymentForm = (remaining?: string): PaymentForm => ({
  amount: remaining ? String(Number(remaining) || "") : "",
  payment_method_id: "CASH",
  reference_number: "",
  note: "",
  paid_at: "",
});

export default function DebtPage() {
  const { storeId } = useStoreId();
  const { role } = useSession();
  const canManage = role === "OWNER" || role === "MANAGER";

  // ===== Filter & daftar =====
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput, 400);
  const [statusFilter, setStatusFilter] = useState<"" | DebtStatus>("");
  const [overdueOnly, setOverdueOnly] = useState(false);

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      search: search.trim() || undefined,
      status: statusFilter || undefined,
      overdue_only: overdueOnly || undefined,
      store_id: storeId ?? undefined,
      order_by: "created_at",
      order_direction: "desc" as const,
    }),
    [page, search, statusFilter, overdueOnly, storeId],
  );

  const { data, isLoading, isFetching, isError, refetch } = useGetDebtsQuery(params);
  const { data: summaryData } = useGetDebtSummaryQuery(storeId ?? undefined);

  const debts = data?.data ?? [];
  const pagination = data?.pagination;
  const summary = summaryData?.data;

  // ===== Detail =====
  const [detailId, setDetailId] = useState<number | null>(null);
  const { data: detailData, isFetching: detailLoading } = useGetDebtByIdQuery(detailId ?? 0, {
    skip: detailId === null,
  });
  const detail = detailData?.data;

  // ===== Form hutang =====
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [detailSource, setDetailSource] = useState<Debt | null>(null);
  const [form, setForm] = useState<DebtForm>(emptyForm);
  const [formError, setFormError] = useState("");

  const formStoreId = editing?.store_id ?? storeId ?? null;

  const { data: customerData, isFetching: customersLoading } = useGetCustomersQuery(
    {
      store_id: formStoreId ?? undefined,
      page: 1,
      page_size: 100,
      order_by: "name",
      order_direction: "asc",
    },
    { skip: !formOpen || formStoreId === null },
  );
  const customers = customerData?.data ?? [];

  // ===== Pembayaran =====
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentForm>(emptyPaymentForm);
  const [paymentError, setPaymentError] = useState("");

  const paymentStoreId = payingDebt?.store_id ?? storeId ?? null;
  const { data: methodData } = useGetPaymentMethodsQuery(
    {
      store_id: paymentStoreId ?? 0,
      only_active: true,
      page_size: 100,
      order_by: "id",
    },
    { skip: paymentStoreId === null },
  );
  const paymentMethods = methodData?.data ?? [];

  const [createDebt, { isLoading: creating }] = useCreateDebtMutation();
  const [updateDebt, { isLoading: updating }] = useUpdateDebtMutation();
  const [deleteDebt, { isLoading: deleting }] = useDeleteDebtMutation();
  const [recordPayment, { isLoading: paying }] = useRecordDebtPaymentMutation();
  const saving = creating || updating;

  const updateForm = (patch: Partial<DebtForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const updatePaymentForm = (patch: Partial<PaymentForm>) =>
    setPaymentForm((prev) => ({ ...prev, ...patch }));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (debt: Debt) => {
    setEditing(debt);
    setForm({
      customer_id: String(debt.customer_id),
      principal_amount: String(Number(debt.principal_amount) || ""),
      due_date: debt.due_date ? debt.due_date.slice(0, 10) : "",
      installment_count: debt.installment_count ? String(debt.installment_count) : "",
      installment_amount: debt.installment_amount
        ? String(Number(debt.installment_amount) || "")
        : "",
      note: debt.note ?? "",
      initial_payment: "",
      payment_method_id: "CASH",
    });
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
  };

  const openDetail = (debt: Debt) => {
    setDetailSource(debt);
    setDetailId(debt.id);
  };

  const closeDetail = () => {
    setDetailId(null);
    setDetailSource(null);
  };

  const openPayment = (debt: Debt) => {
    setPayingDebt(debt);
    setPaymentForm(emptyPaymentForm(debt.remaining_amount));
    setPaymentError("");
  };

  const closePayment = () => {
    if (paying) return;
    setPayingDebt(null);
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError("");

    const dueDate = form.due_date ? form.due_date.slice(0, 10) : null;
    const installmentCount = form.installment_count.trim()
      ? Number(form.installment_count)
      : null;
    const installmentAmount = form.installment_amount.trim()
      ? Number(form.installment_amount)
      : null;

    if (installmentCount !== null && (!Number.isInteger(installmentCount) || installmentCount < 1)) {
      setFormError("Jumlah cicilan minimal 1.");
      return;
    }
    if (installmentAmount !== null && (!Number.isFinite(installmentAmount) || installmentAmount <= 0)) {
      setFormError("Nominal cicilan harus lebih dari 0.");
      return;
    }

    try {
      if (editing) {
        const payload: UpdateDebtDto = {
          due_date: dueDate,
          installment_count: installmentCount,
          installment_amount: installmentAmount,
          note: form.note.trim() || null,
        };
        await updateDebt({ id: editing.id, data: payload }).unwrap();
        notify.success("Hutang diperbarui.");
      } else {
        if (formStoreId === null) {
          setFormError("Pilih toko di header terlebih dahulu.");
          return;
        }
        const customerId = Number(form.customer_id);
        if (!Number.isInteger(customerId) || customerId < 1) {
          setFormError("Pilih pelanggan terlebih dahulu.");
          return;
        }
        const principal = Number(form.principal_amount);
        if (!Number.isFinite(principal) || principal <= 0) {
          setFormError("Nilai hutang harus lebih dari 0.");
          return;
        }
        const initial = form.initial_payment.trim() ? Number(form.initial_payment) : 0;
        if (!Number.isFinite(initial) || initial < 0) {
          setFormError("Pembayaran awal tidak valid.");
          return;
        }
        if (initial > principal) {
          setFormError("Pembayaran awal tidak boleh melebihi nilai hutang.");
          return;
        }

        const payload: CreateDebtDto = {
          store_id: formStoreId,
          customer_id: customerId,
          principal_amount: principal,
          due_date: dueDate,
          installment_count: installmentCount,
          installment_amount: installmentAmount,
          note: form.note.trim() || null,
          initial_payment: initial > 0 ? initial : null,
          payment_method_id: initial > 0 ? form.payment_method_id : null,
        };
        await createDebt(payload).unwrap();
        notify.success("Hutang berhasil dicatat.");
      }
      setFormOpen(false);
      setEditing(null);
      setPage(1);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal menyimpan hutang. Periksa data lalu coba lagi."));
    }
  };

  const handlePaymentSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!payingDebt) return;
    setPaymentError("");

    const amount = Number(paymentForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError("Nominal pembayaran harus lebih dari 0.");
      return;
    }
    if (amount > Number(payingDebt.remaining_amount)) {
      setPaymentError("Nominal melebihi sisa hutang.");
      return;
    }

    const payload: CreateDebtPaymentDto = {
      amount,
      payment_method_id: paymentForm.payment_method_id || "CASH",
      reference_number: paymentForm.reference_number.trim() || null,
      note: paymentForm.note.trim() || null,
      paid_at: paymentForm.paid_at ? new Date(paymentForm.paid_at).toISOString() : null,
    };

    try {
      const result = await recordPayment({ id: payingDebt.id, data: payload }).unwrap();
      notify.success(
        result.debt?.status === "PAID"
          ? "Pembayaran diterima. Hutang lunas."
          : "Pembayaran berhasil dicatat.",
      );
      setPayingDebt(null);
    } catch (err) {
      setPaymentError(errorMessage(err, "Gagal mencatat pembayaran."));
    }
  };

  const handleDelete = async (debt: Debt) => {
    const ok = await confirmDialog({
      title: "Hapus hutang",
      message: `Hapus hutang ${debt.debt_number} milik ${debt.customer_name}? Tindakan ini tidak bisa dibatalkan.`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteDebt(debt.id).unwrap();
      notify.success("Hutang dihapus.");
      if (detailId === debt.id) closeDetail();
    } catch (err) {
      notify.error(
        errorMessage(err, "Hutang yang sudah memiliki pembayaran tidak bisa dihapus."),
      );
    }
  };

  const handleCancel = async (debt: Debt) => {
    const ok = await confirmDialog({
      title: "Batalkan hutang",
      message: `Batalkan hutang ${debt.debt_number} milik ${debt.customer_name}? Hutang batal tidak menerima pembayaran lagi.`,
      confirmText: "Batalkan Hutang",
      variant: "warning",
    });
    if (!ok) return;
    try {
      await updateDebt({ id: debt.id, data: { status: "CANCELLED" } }).unwrap();
      notify.success("Hutang dibatalkan.");
      if (detailId === debt.id) closeDetail();
    } catch (err) {
      notify.error(errorMessage(err, "Gagal membatalkan hutang."));
    }
  };

  const stats = [
    {
      label: "Sisa Piutang",
      value: rupiah(summary?.total_remaining ?? 0),
      icon: Wallet,
      featured: true,
      hint: `${summary?.unpaid_count ?? 0} belum dibayar • ${summary?.partial_count ?? 0} dicicil`,
    },
    {
      label: "Total Hutang",
      value: rupiah(summary?.total_principal ?? 0),
      icon: HandCoins,
      hint: `${summary?.total_debts ?? 0} catatan hutang`,
    },
    {
      label: "Sudah Dibayar",
      value: rupiah(summary?.total_paid ?? 0),
      icon: CheckCircle2,
      hint: `${summary?.paid_count ?? 0} hutang lunas`,
    },
    {
      label: "Jatuh Tempo",
      value: String(summary?.overdue_count ?? 0),
      icon: AlertCircle,
      hint: "Hutang melewati jatuh tempo",
    },
  ];

  const showEmpty = !isLoading && !isError && debts.length === 0;
  const from = pagination ? (pagination.current_page - 1) * pagination.page_size + 1 : 0;
  const to = pagination
    ? Math.min(pagination.current_page * pagination.page_size, pagination.total_items)
    : 0;

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">
            Hutang &amp; Cicilan
          </h1>
          <p className="text-sm text-gray-500">
            Catat piutang pelanggan (kasbon), pantau sisa hutang, dan terima
            pembayaran cicilan.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={storeId === null}
          title={
            storeId === null
              ? "Pilih toko di header untuk mencatat hutang baru"
              : undefined
          }
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Catat Hutang
        </button>
      </div>

      {storeId === null && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Kamu sedang melihat hutang semua toko. Pilih satu toko di header
            untuk mencatat hutang baru.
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
                      ? "truncate text-xl font-bold"
                      : "truncate text-xl font-bold text-gray-800"
                  }
                >
                  {value}
                </p>
                <p
                  className={
                    featured ? "text-[11px] text-blue-100" : "text-[11px] text-gray-400"
                  }
                >
                  {hint}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="rounded-3xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nomor hutang, nama, atau telepon pelanggan"
              className={`${inputClass} pl-10`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "" | DebtStatus);
              setPage(1);
            }}
            className={`${inputClass} w-auto min-w-[160px]`}
          >
            <option value="">Semua Status</option>
            <option value="UNPAID">Belum Dibayar</option>
            <option value="PARTIAL">Dicicil</option>
            <option value="PAID">Lunas</option>
            <option value="CANCELLED">Dibatalkan</option>
          </select>
          <label className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => {
                setOverdueOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            Lewat jatuh tempo
          </label>
          <button
            type="button"
            onClick={() => refetch()}
            className="flex h-[42px] items-center gap-2 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <ReceiptText className="h-4 w-4" />}
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Tabel */}
      <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100 text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Hutang</th>
                <th className="px-6 py-3 font-semibold">Pelanggan</th>
                <th className="px-6 py-3 font-semibold text-right">Pokok</th>
                <th className="px-6 py-3 font-semibold text-right">Sisa</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Jatuh Tempo</th>
                <th className="px-6 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-blue-600" />
                    Memuat data hutang...
                  </td>
                </tr>
              )}
              {isError && !isLoading && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-rose-600">
                    Gagal memuat data hutang.
                  </td>
                </tr>
              )}
              {showEmpty && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <HandCoins className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                    Belum ada catatan hutang.
                  </td>
                </tr>
              )}
              {debts.map((debt) => {
                const overdue =
                  (debt.status === "UNPAID" || debt.status === "PARTIAL") &&
                  debt.due_date !== null &&
                  debt.due_date.slice(0, 10) < new Date().toISOString().slice(0, 10);

                return (
                  <tr key={debt.id} className="hover:bg-gray-50/60">
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => openDetail(debt)}
                        className="text-left font-semibold text-blue-600 hover:underline"
                      >
                        {debt.debt_number}
                      </button>
                      <p className="text-[11px] text-gray-400">
                        Dibuat {formatDateTime(debt.created_at)}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-800">{debt.customer_name}</p>
                      <p className="text-[11px] text-gray-400">
                        {debt.customer_phone || "-"}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right text-gray-700">
                      {rupiah(debt.principal_amount)}
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-gray-800">
                      {rupiah(debt.remaining_amount)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={debt.status} />
                    </td>
                    <td className="px-6 py-4">
                      <span className={overdue ? "font-semibold text-rose-600" : "text-gray-600"}>
                        {formatDate(debt.due_date)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openDetail(debt)}
                          title="Detail"
                          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                        {(debt.status === "UNPAID" || debt.status === "PARTIAL") && (
                          <button
                            type="button"
                            onClick={() => openPayment(debt)}
                            title="Catat pembayaran"
                            className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                          >
                            <CreditCard className="h-4 w-4" />
                          </button>
                        )}
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(debt)}
                              title="Ubah"
                              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {(debt.status === "UNPAID" || debt.status === "PARTIAL") && (
                              <button
                                type="button"
                                onClick={() => handleCancel(debt)}
                                title="Batalkan hutang"
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(debt)}
                              disabled={deleting}
                              title="Hapus"
                              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.total_items > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-6 py-4 text-sm text-gray-600">
            <p>
              Menampilkan {from}-{to} dari {pagination.total_items} hutang
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.current_page <= 1}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium">
                {pagination.current_page} / {pagination.total_pages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPage((p) => Math.min(pagination.total_pages, p + 1))
                }
                disabled={pagination.current_page >= pagination.total_pages}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ===== Modal form hutang ===== */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  {editing ? "Ubah Hutang" : "Catat Hutang Baru"}
                </h2>
                <p className="text-sm text-gray-500">
                  {editing
                    ? "Ubah jatuh tempo, rencana cicilan, atau catatan."
                    : "Hutang pelanggan yang dibayar tunai maupun dicicil."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!editing && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Pelanggan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={form.customer_id}
                      onChange={(e) => updateForm({ customer_id: e.target.value })}
                      className={inputClass}
                      disabled={customersLoading}
                    >
                      <option value="">
                        {customersLoading ? "Memuat pelanggan..." : "Pilih pelanggan"}
                      </option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.phone ? `• ${c.phone}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Nilai Hutang <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                          Rp
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={form.principal_amount}
                          onChange={(e) => updateForm({ principal_amount: e.target.value })}
                          placeholder="0"
                          className={`${inputClass} pl-10`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Pembayaran Awal
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                          Rp
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={form.initial_payment}
                          onChange={(e) => updateForm({ initial_payment: e.target.value })}
                          placeholder="0 (opsional)"
                          className={`${inputClass} pl-10`}
                        />
                      </div>
                    </div>
                  </div>

                  {Number(form.initial_payment) > 0 && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Metode Pembayaran Awal
                      </label>
                      <select
                        value={form.payment_method_id}
                        onChange={(e) =>
                          updateForm({ payment_method_id: e.target.value })
                        }
                        className={inputClass}
                      >
                        {paymentMethods.length === 0 && <option value="CASH">Tunai</option>}
                        {paymentMethods.map((m) => (
                          <option key={m.id} value={m.code}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => updateForm({ due_date: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Jumlah Cicilan
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={form.installment_count}
                    onChange={(e) => updateForm({ installment_count: e.target.value })}
                    placeholder="opsional"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Nominal / Cicilan
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.installment_amount}
                    onChange={(e) => updateForm({ installment_amount: e.target.value })}
                    placeholder="opsional"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Catatan
                </label>
                <textarea
                  value={form.note}
                  onChange={(e) => updateForm({ note: e.target.value })}
                  rows={3}
                  placeholder="Mis. sisa pembayaran pesanan #123"
                  className={inputClass}
                />
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? "Simpan Perubahan" : "Simpan Hutang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Modal pembayaran ===== */}
      {payingDebt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Catat Pembayaran</h2>
                <p className="text-sm text-gray-500">
                  {payingDebt.debt_number} • {payingDebt.customer_name}
                </p>
              </div>
              <button
                type="button"
                onClick={closePayment}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 rounded-2xl bg-gray-50 px-4 py-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Sisa hutang</span>
                <span className="font-semibold text-gray-800">
                  {rupiah(payingDebt.remaining_amount)}
                </span>
              </div>
              {payingDebt.installment_count !== null && (
                <div className="mt-1 flex justify-between text-gray-500">
                  <span>Rencana cicilan</span>
                  <span>
                    {payingDebt.installment_count}x
                    {payingDebt.installment_amount
                      ? ` • ${rupiah(payingDebt.installment_amount)}`
                      : ""}
                  </span>
                </div>
              )}
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Nominal <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(e) => updatePaymentForm({ amount: e.target.value })}
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Metode Pembayaran
                </label>
                <select
                  value={paymentForm.payment_method_id}
                  onChange={(e) =>
                    updatePaymentForm({ payment_method_id: e.target.value })
                  }
                  className={inputClass}
                >
                  {paymentMethods.length === 0 && <option value="CASH">Tunai</option>}
                  {paymentMethods.map((m) => (
                    <option key={m.id} value={m.code}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  No. Referensi
                </label>
                <input
                  value={paymentForm.reference_number}
                  onChange={(e) =>
                    updatePaymentForm({ reference_number: e.target.value })
                  }
                  placeholder="opsional"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Waktu Pembayaran
                </label>
                <input
                  type="datetime-local"
                  value={paymentForm.paid_at}
                  onChange={(e) => updatePaymentForm({ paid_at: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Catatan
                </label>
                <input
                  value={paymentForm.note}
                  onChange={(e) => updatePaymentForm({ note: e.target.value })}
                  placeholder="opsional"
                  className={inputClass}
                />
              </div>

              {paymentError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {paymentError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closePayment}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {paying && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Modal detail ===== */}
      {detailId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  {detail?.debt.debt_number ?? detailSource?.debt_number ?? "Detail Hutang"}
                </h2>
                <p className="text-sm text-gray-500">
                  {detail?.debt.customer_name ?? detailSource?.customer_name}
                  {(detail?.debt.customer_phone ?? detailSource?.customer_phone) && (
                    <> • {detail?.debt.customer_phone ?? detailSource?.customer_phone}</>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading && !detail && (
              <div className="py-10 text-center text-gray-500">
                <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-blue-600" />
                Memuat detail hutang...
              </div>
            )}

            {detail && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={detail.debt.status} />
                  {detail.is_overdue && (
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
                      Lewat jatuh tempo
                    </span>
                  )}
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                    Jatuh tempo: {formatDate(detail.debt.due_date)}
                  </span>
                  {detail.debt.installment_count !== null && (
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                      Cicilan {detail.paid_installments}/{detail.debt.installment_count}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Pokok", value: rupiah(detail.debt.principal_amount) },
                    { label: "Terbayar", value: rupiah(detail.debt.paid_amount) },
                    { label: "Sisa", value: rupiah(detail.debt.remaining_amount) },
                    {
                      label: "Nominal/Cicilan",
                      value: detail.debt.installment_amount
                        ? rupiah(detail.debt.installment_amount)
                        : "-",
                    },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl bg-gray-50 px-4 py-3">
                      <p className="text-[11px] uppercase tracking-wide text-gray-400">
                        {item.label}
                      </p>
                      <p className="text-sm font-semibold text-gray-800">{item.value}</p>
                    </div>
                  ))}
                </div>

                {detail.debt.note && (
                  <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3 text-sm text-gray-600">
                    <p className="mb-1 text-[11px] uppercase tracking-wide text-gray-400">
                      Catatan
                    </p>
                    {detail.debt.note}
                  </div>
                )}

                <div>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <CalendarDays className="h-4 w-4 text-gray-400" />
                    Riwayat Pembayaran
                  </h3>
                  <div className="overflow-hidden rounded-2xl border border-gray-100">
                    <table className="min-w-full divide-y divide-gray-100 text-sm">
                      <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                          <th className="px-4 py-2 font-semibold">Waktu</th>
                          <th className="px-4 py-2 font-semibold">Metode</th>
                          <th className="px-4 py-2 font-semibold">Referensi</th>
                          <th className="px-4 py-2 text-right font-semibold">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {detail.payments.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-4 py-6 text-center text-gray-400">
                              Belum ada pembayaran.
                            </td>
                          </tr>
                        )}
                        {detail.payments.map((p) => (
                          <tr key={p.id}>
                            <td className="px-4 py-2 text-gray-600">
                              {formatDateTime(p.paid_at)}
                            </td>
                            <td className="px-4 py-2 text-gray-600">
                              {p.payment_method_id}
                            </td>
                            <td className="px-4 py-2 text-gray-600">
                              {p.reference_number || "-"}
                            </td>
                            <td className="px-4 py-2 text-right font-semibold text-gray-800">
                              {rupiah(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {(detail.debt.status === "UNPAID" || detail.debt.status === "PARTIAL") && (
                    <button
                      type="button"
                      onClick={() => openPayment(detail.debt)}
                      className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      <CreditCard className="h-4 w-4" />
                      Catat Pembayaran
                    </button>
                  )}
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => openEdit(detail.debt)}
                      className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      <Pencil className="h-4 w-4" />
                      Ubah
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
