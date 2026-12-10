import { useEffect, useState, type FormEvent } from "react";
import { useDispatch } from "react-redux";
import {
  useCreateStoreExpenseMutation,
  useDeleteStoreExpenseMutation,
  useGetStoreExpensesQuery,
  useGetStoreExpenseSummaryQuery,
  useUpdateStoreExpenseMutation,
} from "../features/expense/storeExpenseApi";
import {
  cashApi,
  useGetCashSessionsQuery,
} from "../features/cash/cashApi";
import { ownerReportApi } from "../features/owner_report/ownerReportApi";
import type {
  CreateStoreExpenseDto,
  StoreExpense,
} from "../types/dto_store_expense";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { confirmDialog } from "../utils/confirm";
import { notify } from "../utils/notification";

export const PAGE_SIZE = 10;

const pad = (n: number) => String(n).padStart(2, "0");

/** Tanggal hari ini untuk <input type="date"> (waktu lokal). */
export const todayInput = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export interface StoreExpenseForm {
  store_id: string;
  expense_date: string;
  category: string;
  description: string;
  amount: string;
  notes: string;
  pay_from_cash: boolean;
  cash_session_id: string;
}

export const makeEmptyForm = (): StoreExpenseForm => ({
  store_id: "",
  expense_date: todayInput(),
  category: "Operasional",
  description: "",
  amount: "",
  notes: "",
  pay_from_cash: false,
  cash_session_id: "",
});

export function useStoreExpense() {
  // ===== UI state =====
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<StoreExpense | null>(null);
  const [form, setForm] = useState<StoreExpenseForm>(makeEmptyForm);
  const [formError, setFormError] = useState("");

  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = semua toko milik owner).
  const { storeId } = useStoreId();
  const dispatch = useDispatch();

  // Kembali ke halaman 1 saat toko berganti.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [storeId]);

  // ===== API =====
  const { data, isLoading, isFetching, isError, refetch } =
    useGetStoreExpensesQuery({
      page,
      page_size: PAGE_SIZE,
      search: debouncedQuery,
      order_by: "expense_date",
      order_direction: "desc",
      ...(storeId !== null ? { store_id: storeId } : {}),
      ...(category ? { category } : {}),
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
    });

  const summaryParams = {
    ...(storeId !== null ? { store_id: storeId } : {}),
    ...(category ? { category } : {}),
    ...(startDate ? { start_date: startDate } : {}),
    ...(endDate ? { end_date: endDate } : {}),
  };
  const { data: summaryData, isLoading: isSummaryLoading } =
    useGetStoreExpenseSummaryQuery(summaryParams);

  // Sesi kas yang masih terbuka untuk toko pada form (untuk opsi "bayar dari kas").
  const targetStoreId = form.store_id ? Number(form.store_id) : null;
  const { data: sessionData, isLoading: isSessionsLoading } =
    useGetCashSessionsQuery(
      {
        store_id: targetStoreId ?? undefined,
        status: "OPEN",
        page_size: 100,
        order_by: "opened_at",
        order_direction: "desc",
      },
      { skip: !showModal || targetStoreId === null },
    );
  const openSessions = sessionData?.data ?? [];

  const [createExpense, { isLoading: creating }] =
    useCreateStoreExpenseMutation();
  const [updateExpense, { isLoading: updating }] =
    useUpdateStoreExpenseMutation();
  const [deleteExpense, { isLoading: deleting }] =
    useDeleteStoreExpenseMutation();

  const expenses = data?.data ?? [];
  const pagination = data?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;

  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  const summary = summaryData?.data;
  const isSaving = creating || updating;

  // ===== Handlers =====
  const handleSearch = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const handleCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const handleStartDate = (value: string) => {
    setStartDate(value);
    setPage(1);
  };

  const handleEndDate = (value: string) => {
    setEndDate(value);
    setPage(1);
  };

  const resetFilters = () => {
    setQuery("");
    setCategory("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const goToPage = (n: number) => {
    if (n >= 1 && n <= totalPages) setPage(n);
  };

  const updateForm = (patch: Partial<StoreExpenseForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...makeEmptyForm(),
      store_id: storeId !== null ? String(storeId) : "",
    });
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (expense: StoreExpense) => {
    setEditing(expense);
    setForm({
      store_id: String(expense.store_id),
      expense_date: expense.expense_date?.slice(0, 10) ?? todayInput(),
      category: expense.category,
      description: expense.description,
      amount: String(expense.amount ?? ""),
      notes: expense.notes ?? "",
      pay_from_cash: expense.cash_session_id !== null,
      cash_session_id:
        expense.cash_session_id !== null ? String(expense.cash_session_id) : "",
    });
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setForm(makeEmptyForm());
    setFormError("");
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError("");

    if (editing === null) {
      const formStoreId = Number(form.store_id);
      if (!Number.isInteger(formStoreId) || formStoreId < 1) {
        setFormError("Pilih toko di header terlebih dahulu.");
        return;
      }
    }

    if (!form.expense_date) {
      setFormError("Tanggal pengeluaran wajib diisi.");
      return;
    }
    if (!form.category.trim()) {
      setFormError("Kategori pengeluaran wajib diisi.");
      return;
    }
    if (!form.description.trim()) {
      setFormError("Keterangan pengeluaran wajib diisi.");
      return;
    }

    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Nominal pengeluaran harus lebih dari 0.");
      return;
    }

    if (form.pay_from_cash) {
      const sessionId = Number(form.cash_session_id);
      if (!Number.isInteger(sessionId) || sessionId < 1) {
        setFormError("Pilih sesi kas yang membayar pengeluaran ini.");
        return;
      }
    }

    const data = {
      expense_date: form.expense_date,
      category: form.category.trim(),
      description: form.description.trim(),
      amount: String(amount),
      notes: form.notes.trim() || null,
      cash_session_id: form.pay_from_cash ? Number(form.cash_session_id) : null,
    };

    try {
      if (editing !== null) {
        await updateExpense({ id: editing.id, data }).unwrap();
        notify.success("Pengeluaran diperbarui.");
      } else {
        const body: CreateStoreExpenseDto = {
          store_id: Number(form.store_id),
          ...data,
        };
        await createExpense(body).unwrap();
        setPage(1);
        notify.success("Pengeluaran ditambahkan.");
      }
      dispatch(
        cashApi.util.invalidateTags([
          { type: "CashTransaction", id: "LIST" },
          { type: "CashSession", id: "LIST" },
          { type: "CashSession", id: "ACTIVE" },
          { type: "CashReport", id: "LIST" },
        ]),
      );
      dispatch(ownerReportApi.util.invalidateTags([{ type: "OwnerReport" }]));
      closeModal();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan pengeluaran. Periksa data lalu coba lagi.";
      setFormError(message);
    }
  };

  const handleDelete = async (expense: StoreExpense) => {
    const confirmed = await confirmDialog({
      title: "Hapus pengeluaran",
      message: `Hapus pengeluaran "${expense.description}"? Tindakan ini tidak bisa dibatalkan.`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      await deleteExpense(expense.id).unwrap();
      dispatch(
        cashApi.util.invalidateTags([
          { type: "CashTransaction", id: "LIST" },
          { type: "CashSession", id: "LIST" },
          { type: "CashSession", id: "ACTIVE" },
          { type: "CashReport", id: "LIST" },
        ]),
      );
      dispatch(ownerReportApi.util.invalidateTags([{ type: "OwnerReport" }]));
      // Jika item terakhir di halaman, mundur satu halaman.
      if (expenses.length === 1 && page > 1) setPage(page - 1);
      notify.success("Pengeluaran dihapus.");
    } catch {
      notify.error("Gagal menghapus pengeluaran.");
    }
  };

  return {
    // data
    expenses,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    summary,
    // cash sessions for "bayar dari kas"
    openSessions,
    isSessionsLoading,
    // status
    isLoading,
    isSummaryLoading,
    isFetching,
    isError,
    isSaving,
    deleting,
    refetch,
    // filter state
    query,
    category,
    startDate,
    endDate,
    // modal state
    showModal,
    editing,
    form,
    formError,
    // handlers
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
  };
}
