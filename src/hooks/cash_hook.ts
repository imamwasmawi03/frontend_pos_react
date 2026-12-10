import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  useCloseCashSessionMutation,
  useCreateCashTransactionMutation,
  useGetActiveCashSessionQuery,
  useGetCashReportQuery,
  useGetCashSessionReportQuery,
  useGetCashSessionsQuery,
  useGetCashTransactionsQuery,
  useOpenCashSessionMutation,
} from "../features/cash/cashApi";
import type {
  CashSession,
  CashSessionStatus,
  CashTransactionType,
} from "../types/dto_cash";
import { useStoreId } from "../context/StoreContext";
import { useSession } from "../context/SessionContext";

export const PAGE_SIZE = 10;

// `EXPENSE` tidak manual lagi: dibuat otomatis dari menu Pengeluaran.
export const MANUAL_TYPES: Exclude<CashTransactionType, "CASH_SALE">[] = [
  "CASH_IN",
  "CASH_OUT",
  "REFUND",
];

export type ManualCashTransactionType = (typeof MANUAL_TYPES)[number];

export interface CashTransactionForm {
  transaction_type: ManualCashTransactionType;
  amount: string;
  description: string;
  reference_type: string;
  reference_id: string;
}

export const emptyTransactionForm = (): CashTransactionForm => ({
  transaction_type: "CASH_IN",
  amount: "",
  description: "",
  reference_type: "",
  reference_id: "",
});

export function useCash() {
  // ===== UI state =====
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<CashSessionStatus | "">("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [openingCash, setOpeningCash] = useState("");
  const [openingNotes, setOpeningNotes] = useState("");
  const [openError, setOpenError] = useState("");

  const [closeModal, setCloseModal] = useState(false);
  const [actualCash, setActualCash] = useState("");
  const [closeNotes, setCloseNotes] = useState("");
  const [closeError, setCloseError] = useState("");

  const [txForm, setTxForm] = useState<CashTransactionForm>(emptyTransactionForm);
  const [txError, setTxError] = useState("");

  const { storeId } = useStoreId();
  const { canViewAllStoreData } = useSession();

  // Reset state saat toko berganti.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
    setSelectedId(null);
    setTxForm(emptyTransactionForm());
    setTxError("");
    setOpenError("");
    setCloseError("");
  }, [storeId]);

  // ===== API =====
  const {
    data: sessionData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetCashSessionsQuery({
    page,
    page_size: PAGE_SIZE,
    ...(storeId !== null ? { store_id: storeId } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(startDate ? { start_date: startDate } : {}),
    ...(endDate ? { end_date: endDate } : {}),
    order_by: "opened_at",
    order_direction: "desc",
  });

  const activeQuery = useGetActiveCashSessionQuery(
    { store_id: storeId ?? 0 },
    { skip: storeId === null }
  );

  const sessions = sessionData?.data ?? [];
  const pagination = sessionData?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;
  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  const selectedSession =
    selectedId !== null
      ? sessions.find((session) => session.id === selectedId) ?? null
      : null;
  const activeSession = activeQuery.data?.data ?? null;
  const currentSession: CashSession | null = selectedSession ?? activeSession;

  const reportQuery = useGetCashSessionReportQuery(currentSession?.id ?? 0, {
    skip: currentSession === null,
  });

  const transactionsQuery = useGetCashTransactionsQuery(
    {
      session_id: currentSession?.id,
      page: 1,
      page_size: 100,
    },
    { skip: currentSession === null }
  );

  const reportParams = useMemo(
    () => ({
      ...(storeId !== null ? { store_id: storeId } : {}),
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
    }),
    [storeId, startDate, endDate]
  );

  const storeReportQuery = useGetCashReportQuery(reportParams, {
    skip: storeId === null && !canViewAllStoreData,
  });

  const [openSession, { isLoading: opening }] = useOpenCashSessionMutation();
  const [closeSession, { isLoading: closing }] = useCloseCashSessionMutation();
  const [createTransaction, { isLoading: creatingTx }] =
    useCreateCashTransactionMutation();

  const report = reportQuery.data?.data;
  const transactions = transactionsQuery.data?.data ?? [];
  const storeReport = storeReportQuery.data?.data;

  // ===== Handlers =====
  const goToPage = (n: number) => {
    if (n >= 1 && n <= totalPages) setPage(n);
  };

  const selectSession = (session: CashSession) => {
    setSelectedId(session.id);
    setTxError("");
  };

  const handleOpen = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setOpenError("");

    if (storeId === null) {
      setOpenError("Pilih toko di header terlebih dahulu.");
      return;
    }

    const amount = Number(openingCash);
    if (!Number.isFinite(amount) || amount < 0) {
      setOpenError("Saldo awal kas tidak boleh negatif.");
      return;
    }

    try {
      const res = await openSession({
        store_id: storeId,
        opening_cash: String(amount),
        notes: openingNotes.trim() || null,
      }).unwrap();
      if (res.session) setSelectedId(res.session.id);
      setOpeningCash("");
      setOpeningNotes("");
      await activeQuery.refetch();
      refetch();
    } catch (err) {
      setOpenError(
        (err as { data?: { message?: string } })?.data?.message ??
          "Gagal membuka sesi kas."
      );
    }
  };

  const openCloseModal = () => {
    setActualCash(
      currentSession?.expected_cash ? String(currentSession.expected_cash) : ""
    );
    setCloseNotes("");
    setCloseError("");
    setCloseModal(true);
  };

  const closeCloseModal = () => {
    setCloseModal(false);
    setActualCash("");
    setCloseNotes("");
    setCloseError("");
  };

  const handleClose = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setCloseError("");

    if (!currentSession) {
      setCloseError("Tidak ada sesi kas yang dipilih.");
      return;
    }

    const amount = Number(actualCash);
    if (!Number.isFinite(amount) || amount < 0) {
      setCloseError("Saldo aktual kas tidak boleh negatif.");
      return;
    }

    try {
      await closeSession({
        id: currentSession.id,
        data: {
          actual_cash: String(amount),
          notes: closeNotes.trim() || null,
        },
      }).unwrap();
      closeCloseModal();
      await activeQuery.refetch();
      refetch();
      reportQuery.refetch();
    } catch (err) {
      setCloseError(
        (err as { data?: { message?: string } })?.data?.message ??
          "Gagal menutup sesi kas."
      );
    }
  };

  const updateTxForm = (patch: Partial<CashTransactionForm>) =>
    setTxForm((prev) => ({ ...prev, ...patch }));

  const handleTransaction = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setTxError("");

    if (!currentSession) {
      setTxError("Pilih sesi kas terlebih dahulu.");
      return;
    }

    const amount = Number(txForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setTxError("Nominal transaksi harus lebih dari 0.");
      return;
    }

    if (!txForm.description.trim()) {
      setTxError("Keterangan transaksi wajib diisi.");
      return;
    }

    const referenceId = txForm.reference_id.trim();
    if (referenceId !== "" && (!Number.isInteger(Number(referenceId)) || Number(referenceId) < 1)) {
      setTxError("ID referensi harus berupa angka bulat positif.");
      return;
    }

    try {
      await createTransaction({
        session_id: currentSession.id,
        transaction_type: txForm.transaction_type,
        amount: String(amount),
        description: txForm.description.trim(),
        reference_type: txForm.reference_type.trim() || null,
        reference_id: referenceId === "" ? null : Number(referenceId),
      }).unwrap();
      setTxForm(emptyTransactionForm());
      await Promise.all([
        transactionsQuery.refetch(),
        reportQuery.refetch(),
        refetch(),
        activeQuery.refetch(),
        storeReportQuery.refetch(),
      ]);
    } catch (err) {
      setTxError(
        (err as { data?: { message?: string } })?.data?.message ??
          "Gagal menyimpan transaksi kas."
      );
    }
  };

  const resetFilters = () => {
    setStatusFilter("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  return {
    // context
    storeId,
    // data
    sessions,
    currentSession,
    activeSession,
    report,
    transactions,
    storeReport,
    // pagination
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    // status
    isLoading,
    isFetching,
    isError,
    isReportLoading: reportQuery.isLoading,
    isTransactionsLoading: transactionsQuery.isLoading,
    isStoreReportLoading: storeReportQuery.isLoading,
    refetch,
    // filters
    statusFilter,
    startDate,
    endDate,
    // open form
    openingCash,
    openingNotes,
    openError,
    opening,
    // close form
    closeModal,
    actualCash,
    closeNotes,
    closeError,
    closing,
    // transaction form
    txForm,
    txError,
    creatingTx,
    // handlers
    setStatusFilter,
    setStartDate,
    setEndDate,
    setOpeningCash,
    setOpeningNotes,
    setActualCash,
    setCloseNotes,
    goToPage,
    selectSession,
    handleOpen,
    openCloseModal,
    closeCloseModal,
    handleClose,
    updateTxForm,
    handleTransaction,
    resetFilters,
  };
}
